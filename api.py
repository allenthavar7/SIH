import asyncio
import json
import sqlite3
import time
import threading
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

import websockets
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pymavlink import mavutil


# ============================================================
# AERO-DT CONFIGURATION
# ============================================================

MAVLINK_CONNECTION = "tcp:127.0.0.1:5762"

WEBSOCKET_HOST = "127.0.0.1"
WEBSOCKET_PORT = 8765

API_HOST = "127.0.0.1"
API_PORT = 9000

# Keep database beside this api.py file.
DATABASE_FILE = Path(__file__).resolve().parent / "telemetry.db"

# Save approximately one database record per second.
DATABASE_INTERVAL = 1.0

# Send live telemetry to React every 100 ms.
WEBSOCKET_INTERVAL = 0.1


# ============================================================
# DATABASE
# ============================================================

db_lock = threading.Lock()


def get_db_connection():
    connection = sqlite3.connect(
        DATABASE_FILE,
        check_same_thread=False,
    )

    connection.row_factory = sqlite3.Row

    return connection


def initialize_database():
    connection = get_db_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS telemetry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                timestamp TEXT NOT NULL,

                latitude REAL,
                longitude REAL,
                altitude REAL,

                airspeed REAL,
                ground_speed REAL,
                heading REAL,
                throttle REAL,

                roll REAL,
                pitch REAL,
                yaw REAL,

                battery_voltage REAL,
                battery_remaining REAL
            )
            """
        )

        cursor.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_telemetry_timestamp
            ON telemetry(timestamp)
            """
        )

        connection.commit()

    finally:
        connection.close()

    print(f"Telemetry database ready: {DATABASE_FILE}")


def save_telemetry(telemetry):
    connection = get_db_connection()

    try:
        with db_lock:
            connection.execute(
                """
                INSERT INTO telemetry (
                    timestamp,

                    latitude,
                    longitude,
                    altitude,

                    airspeed,
                    ground_speed,
                    heading,
                    throttle,

                    roll,
                    pitch,
                    yaw,

                    battery_voltage,
                    battery_remaining
                )
                VALUES (
                    ?,

                    ?,
                    ?,
                    ?,

                    ?,
                    ?,
                    ?,
                    ?,

                    ?,
                    ?,
                    ?,

                    ?,
                    ?
                )
                """,
                (
                    telemetry.get("timestamp"),

                    telemetry.get("latitude"),
                    telemetry.get("longitude"),
                    telemetry.get("altitude"),

                    telemetry.get("airspeed"),
                    telemetry.get("groundSpeed"),
                    telemetry.get("heading"),
                    telemetry.get("throttle"),

                    telemetry.get("roll"),
                    telemetry.get("pitch"),
                    telemetry.get("yaw"),

                    telemetry.get("batteryVoltage"),
                    telemetry.get("batteryRemaining"),
                ),
            )

            connection.commit()

    finally:
        connection.close()


def get_latest_records(limit=100):
    connection = get_db_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT
                id,
                timestamp,

                latitude,
                longitude,
                altitude,

                airspeed,
                ground_speed,
                heading,
                throttle,

                roll,
                pitch,
                yaw,

                battery_voltage,
                battery_remaining

            FROM telemetry

            ORDER BY id DESC

            LIMIT ?
            """,
            (limit,),
        )

        rows = cursor.fetchall()

        # Database returns newest → oldest.
        # Frontend charts are easier to use oldest → newest.
        rows = list(reversed(rows))

        records = []

        for row in rows:
            records.append(
                {
                    "id": row["id"],
                    "timestamp": row["timestamp"],

                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "altitude": row["altitude"],

                    "airspeed": row["airspeed"],
                    "groundSpeed": row["ground_speed"],
                    "heading": row["heading"],
                    "throttle": row["throttle"],

                    "roll": row["roll"],
                    "pitch": row["pitch"],
                    "yaw": row["yaw"],

                    "batteryVoltage": row["battery_voltage"],
                    "batteryRemaining": row["battery_remaining"],
                }
            )

        return records

    finally:
        connection.close()


def get_record_count():
    connection = get_db_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT COUNT(*) AS count
            FROM telemetry
            """
        )

        row = cursor.fetchone()

        return int(row["count"])

    finally:
        connection.close()


# ============================================================
# SHARED TELEMETRY STATE
# ============================================================

telemetry_state = {
    "timestamp": None,

    # Position
    "latitude": None,
    "longitude": None,
    "altitude": None,

    # Flight
    "airspeed": None,
    "groundSpeed": None,
    "heading": None,
    "throttle": None,

    # Attitude
    "roll": None,
    "pitch": None,
    "yaw": None,

    # Power
    "batteryVoltage": None,
    "batteryRemaining": None,
}

telemetry_lock = threading.Lock()


def get_current_telemetry():
    with telemetry_lock:
        return telemetry_state.copy()


def update_telemetry(updates):
    with telemetry_lock:
        telemetry_state.update(updates)

        telemetry_state["timestamp"] = (
            datetime.now(timezone.utc).isoformat()
        )


# ============================================================
# MAVLINK
# ============================================================

mavlink_connection = None


def connect_to_sitl():
    global mavlink_connection

    print(
        f"Connecting to ArduPlane SITL on "
        f"{MAVLINK_CONNECTION}..."
    )

    connection = mavutil.mavlink_connection(
        MAVLINK_CONNECTION
    )

    print("Waiting for heartbeat...")

    connection.wait_heartbeat()

    print(
        f"Connected to system "
        f"{connection.target_system}, "
        f"component "
        f"{connection.target_component}"
    )

    mavlink_connection = connection

    return connection


def read_mavlink_forever():
    """
    Runs in a background thread.

    Reads telemetry from ArduPilot SITL
    and updates the shared telemetry state.
    """

    while True:

        connection = None

        try:
            connection = connect_to_sitl()

            radians_to_degrees = 57.295779513

            while True:

                message = connection.recv_match(
                    type=[
                        "GLOBAL_POSITION_INT",
                        "VFR_HUD",
                        "ATTITUDE",
                        "SYS_STATUS",
                    ],
                    blocking=True,
                    timeout=1,
                )

                if message is None:
                    continue

                message_type = message.get_type()

                # ====================================================
                # POSITION
                # ====================================================

                if message_type == "GLOBAL_POSITION_INT":

                    update_telemetry(
                        {
                            "latitude":
                                message.lat / 1e7,

                            "longitude":
                                message.lon / 1e7,

                            "altitude":
                                message.relative_alt / 1000.0,
                        }
                    )

                # ====================================================
                # FLIGHT DATA
                # ====================================================

                elif message_type == "VFR_HUD":

                    update_telemetry(
                        {
                            "airspeed":
                                float(message.airspeed),

                            "groundSpeed":
                                float(message.groundspeed),

                            "heading":
                                float(message.heading),

                            "throttle":
                                float(message.throttle),
                        }
                    )

                # ====================================================
                # ATTITUDE
                # ====================================================

                elif message_type == "ATTITUDE":

                    update_telemetry(
                        {
                            "roll":
                                message.roll
                                * radians_to_degrees,

                            "pitch":
                                message.pitch
                                * radians_to_degrees,

                            "yaw":
                                message.yaw
                                * radians_to_degrees,
                        }
                    )

                # ====================================================
                # BATTERY
                # ====================================================

                elif message_type == "SYS_STATUS":

                    updates = {}

                    if message.voltage_battery != 65535:
                        updates["batteryVoltage"] = (
                            message.voltage_battery / 1000.0
                        )

                    if message.battery_remaining != -1:
                        updates["batteryRemaining"] = (
                            float(message.battery_remaining)
                        )

                    if updates:
                        update_telemetry(updates)

        except Exception as error:

            print(
                f"MAVLink reader error: {error}"
            )

            print(
                "Retrying MAVLink connection in 3 seconds..."
            )

            time.sleep(3)


# ============================================================
# DATABASE BACKGROUND WRITER
# ============================================================

async def database_writer():
    """
    Saves telemetry periodically.

    The database is NOT limited to 30 records.
    It continues accumulating historical telemetry.
    """

    last_saved_time = 0.0

    while True:

        try:

            telemetry = get_current_telemetry()

            timestamp = telemetry.get("timestamp")

            current_time = asyncio.get_running_loop().time()

            if (
                timestamp is not None
                and current_time - last_saved_time
                >= DATABASE_INTERVAL
            ):

                save_telemetry(telemetry)

                last_saved_time = current_time

        except Exception as error:

            print(
                f"Database writer error: {error}"
            )

        await asyncio.sleep(0.1)


# ============================================================
# WEBSOCKET
# ============================================================

connected_clients = set()


async def telemetry_server(websocket):
    """
    WebSocket endpoint:

        ws://127.0.0.1:8765
    """

    print(
        "AERO-DT WebSocket client connected"
    )

    connected_clients.add(websocket)

    try:

        while True:

            telemetry = get_current_telemetry()

            await websocket.send(
                json.dumps(telemetry)
            )

            await asyncio.sleep(
                WEBSOCKET_INTERVAL
            )

    except websockets.exceptions.ConnectionClosed:

        print(
            "AERO-DT WebSocket client disconnected"
        )

    except Exception as error:

        print(
            f"WebSocket error: {error}"
        )

    finally:

        connected_clients.discard(websocket)


# ============================================================
# FASTAPI ENDPOINTS
# ============================================================

@app.get("/")
async def root():
    return {
        "name": "AERO-DT API",
        "version": "1.0.0",
        "status": "running",
        "websocket": (
            f"ws://{WEBSOCKET_HOST}:{WEBSOCKET_PORT}"
        ),
        "endpoints": [
            "/api/telemetry/latest",
            "/api/telemetry/history",
            "/api/telemetry/count",
            "/api/health",
        ],
    }


@app.get("/api/health")
async def health():
    telemetry = get_current_telemetry()

    return {
        "status": "ok",

        "database": {
            "connected": True,
            "records": get_record_count(),
        },

        "telemetry": {
            "available": (
                telemetry["timestamp"] is not None
            ),
            "last_update": telemetry["timestamp"],
        },

        "websocket": {
            "host": WEBSOCKET_HOST,
            "port": WEBSOCKET_PORT,
            "clients": len(connected_clients),
        },
    }


@app.get("/api/telemetry/latest")
async def latest_telemetry():
    """
    Returns the latest live telemetry.
    """

    return get_current_telemetry()


@app.get("/api/telemetry/history")
async def telemetry_history(
    limit: int = Query(
        default=100,
        ge=1,
        le=5000,
    )
):
    """
    Returns historical telemetry from SQLite.

    Example:

        /api/telemetry/history?limit=100
    """

    records = get_latest_records(limit)

    return {
        "count": len(records),
        "data": records,
    }


@app.get("/api/telemetry/count")
async def telemetry_count():
    """
    Returns total number of telemetry
    records stored in SQLite.
    """

    return {
        "count": get_record_count()
    }


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ============================================================
# APPLICATION LIFESPAN
# ============================================================

@asynccontextmanager
async def lifespan(application: FastAPI):

    print()
    print("========================================")
    print("        AERO-DT BACKEND SERVER")
    print("========================================")
    print()

    # --------------------------------------------------------
    # Database
    # --------------------------------------------------------

    initialize_database()

    # --------------------------------------------------------
    # Start MAVLink reader
    # --------------------------------------------------------

    loop = asyncio.get_running_loop()

    mavlink_task = loop.run_in_executor(
        None,
        read_mavlink_forever,
    )

    # --------------------------------------------------------
    # Start database writer
    # --------------------------------------------------------

    database_task = asyncio.create_task(
        database_writer()
    )

    # --------------------------------------------------------
    # Start WebSocket server
    # --------------------------------------------------------

    websocket_server = None

    try:

        websocket_server = await websockets.serve(
            telemetry_server,
            WEBSOCKET_HOST,
            WEBSOCKET_PORT,
        )

        print(
            f"WebSocket:"
            f" ws://{WEBSOCKET_HOST}:{WEBSOCKET_PORT}"
        )

    except OSError as error:

        print(
            f"WARNING: Could not start WebSocket "
            f"on port {WEBSOCKET_PORT}: {error}"
        )

        print(
            "Make sure another telemetry server "
            "is not already using this port."
        )

    # --------------------------------------------------------
    # Server information
    # --------------------------------------------------------

    print(
        f"FastAPI:"
        f" http://{API_HOST}:{API_PORT}"
    )

    print()
    print("Available REST endpoints:")
    print(
        "  GET /"
    )
    print(
        "  GET /api/health"
    )
    print(
        "  GET /api/telemetry/latest"
    )
    print(
        "  GET /api/telemetry/history"
    )
    print(
        "  GET /api/telemetry/count"
    )

    print()
    print(
        "Swagger:"
        f" http://{API_HOST}:{API_PORT}/docs"
    )

    print()
    print(
        "AERO-DT backend is running."
    )

    print()

    try:

        yield

    finally:

        print(
            "Stopping AERO-DT backend..."
        )

        database_task.cancel()

        try:
            await database_task
        except asyncio.CancelledError:
            pass

        if websocket_server is not None:

            websocket_server.close()

            await websocket_server.wait_closed()

        print(
            "AERO-DT backend stopped."
        )


# ============================================================
# CREATE FASTAPI APP WITH LIFESPAN
# ============================================================

app.router.lifespan_context = lifespan


# ============================================================
# RUN DIRECTLY
# ============================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "api:app",
        host=API_HOST,
        port=API_PORT,
        reload=False,
    )