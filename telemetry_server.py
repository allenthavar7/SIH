import asyncio
import json
import os
import sqlite3
import threading
import time
import uuid
from datetime import datetime, timezone

import websockets
from pymavlink import mavutil


# ============================================================
# CONFIGURATION
# ============================================================

MAVLINK_CONNECTION = "tcp:127.0.0.1:5762"

WEBSOCKET_HOST = "127.0.0.1"
WEBSOCKET_PORT = 8765

DATABASE_PATH = "aero_dt.db"

TELEMETRY_RATE_HZ = 20


# ============================================================
# GLOBAL STATE
# ============================================================

connected_clients = set()

telemetry_loop = None
telemetry_task = None

latest_telemetry = None

mission_id = str(uuid.uuid4())


# ============================================================
# DATABASE
# ============================================================

def create_database():
    """
    Create the telemetry database and required tables.
    """

    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.cursor()

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS missions (
            id TEXT PRIMARY KEY,
            started_at TEXT NOT NULL,
            ended_at TEXT,
            source TEXT NOT NULL
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            mission_id TEXT NOT NULL,

            timestamp TEXT NOT NULL,

            latitude REAL,
            longitude REAL,
            altitude REAL,

            airspeed REAL,
            ground_speed REAL,
            heading REAL,

            roll REAL,
            pitch REAL,
            yaw REAL,

            throttle REAL,

            battery_voltage REAL,
            battery_remaining REAL,

            FOREIGN KEY (mission_id)
                REFERENCES missions(id)
        )
        """
    )

    cursor.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_telemetry_mission_time
        ON telemetry(mission_id, timestamp)
        """
    )

    connection.commit()
    connection.close()

    print(f"Telemetry database ready: {DATABASE_PATH}")


def create_mission():
    """
    Create a new telemetry session.
    """

    connection = sqlite3.connect(DATABASE_PATH)

    started_at = datetime.now(timezone.utc).isoformat()

    connection.execute(
        """
        INSERT INTO missions (
            id,
            started_at,
            source
        )
        VALUES (?, ?, ?)
        """,
        (
            mission_id,
            started_at,
            "ArduPlane SITL",
        ),
    )

    connection.commit()
    connection.close()

    print(f"Mission session created: {mission_id}")


def close_mission():
    """
    Mark the current mission session as finished.
    """

    connection = sqlite3.connect(DATABASE_PATH)

    ended_at = datetime.now(timezone.utc).isoformat()

    connection.execute(
        """
        UPDATE missions
        SET ended_at = ?
        WHERE id = ?
        """,
        (
            ended_at,
            mission_id,
        ),
    )

    connection.commit()
    connection.close()


def store_telemetry(data):
    """
    Store one telemetry sample in SQLite.
    """

    connection = sqlite3.connect(DATABASE_PATH)

    connection.execute(
        """
        INSERT INTO telemetry (
            mission_id,
            timestamp,

            latitude,
            longitude,
            altitude,

            airspeed,
            ground_speed,
            heading,

            roll,
            pitch,
            yaw,

            throttle,

            battery_voltage,
            battery_remaining
        )
        VALUES (
            ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?,
            ?, ?
        )
        """,
        (
            mission_id,
            data["timestamp"],

            data["latitude"],
            data["longitude"],
            data["altitude"],

            data["airspeed"],
            data["groundSpeed"],
            data["heading"],

            data["roll"],
            data["pitch"],
            data["yaw"],

            data["throttle"],

            data["batteryVoltage"],
            data["batteryRemaining"],
        ),
    )

    connection.commit()
    connection.close()


# ============================================================
# MAVLINK
# ============================================================

def connect_to_sitl():
    """
    Connect to ArduPlane SITL and wait for heartbeat.
    """

    print()
    print("=" * 60)
    print("AERO-DT MAVLINK CONNECTION")
    print("=" * 60)

    print(f"Connecting to: {MAVLINK_CONNECTION}")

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

    print("=" * 60)

    return connection


def read_telemetry(connection):
    """
    Read MAVLink telemetry.

    This function blocks while waiting for MAVLink messages.
    It is intended to run in a background thread.
    """

    data = {
        "timestamp": None,

        "latitude": None,
        "longitude": None,
        "altitude": None,

        "airspeed": None,
        "groundSpeed": None,
        "heading": None,

        "roll": None,
        "pitch": None,
        "yaw": None,

        "throttle": None,

        "batteryVoltage": None,
        "batteryRemaining": None,
    }

    radians_to_degrees = 57.295779513

    last_emit = 0

    while True:

        message = connection.recv_match(
            type=[
                "GLOBAL_POSITION_INT",
                "VFR_HUD",
                "ATTITUDE",
                "SYS_STATUS",
            ],
            blocking=True,
            timeout=2,
        )

        if message is None:
            continue

        message_type = message.get_type()

        # ----------------------------------------------------
        # POSITION
        # ----------------------------------------------------

        if message_type == "GLOBAL_POSITION_INT":

            data["latitude"] = message.lat / 1e7

            data["longitude"] = message.lon / 1e7

            data["altitude"] = message.relative_alt / 1000.0

        # ----------------------------------------------------
        # SPEED / HEADING / THROTTLE
        # ----------------------------------------------------

        elif message_type == "VFR_HUD":

            data["airspeed"] = float(message.airspeed)

            data["groundSpeed"] = float(
                message.groundspeed
            )

            data["heading"] = int(message.heading)

            data["throttle"] = float(message.throttle)

        # ----------------------------------------------------
        # ATTITUDE
        # ----------------------------------------------------

        elif message_type == "ATTITUDE":

            data["roll"] = (
                message.roll *
                radians_to_degrees
            )

            data["pitch"] = (
                message.pitch *
                radians_to_degrees
            )

            data["yaw"] = (
                message.yaw *
                radians_to_degrees
            )

        # ----------------------------------------------------
        # BATTERY
        # ----------------------------------------------------

        elif message_type == "SYS_STATUS":

            if message.voltage_battery != 65535:

                data["batteryVoltage"] = (
                    message.voltage_battery / 1000.0
                )

            if message.battery_remaining != -1:

                data["batteryRemaining"] = (
                    message.battery_remaining
                )

        # ----------------------------------------------------
        # LIMIT OUTPUT RATE
        # ----------------------------------------------------

        now = time.monotonic()

        minimum_interval = 1.0 / TELEMETRY_RATE_HZ

        if now - last_emit < minimum_interval:
            continue

        # Only emit once we have useful telemetry.
        if (
            data["altitude"] is None
            and data["airspeed"] is None
            and data["roll"] is None
        ):
            continue

        data["timestamp"] = (
            datetime.now(timezone.utc).isoformat()
        )

        last_emit = now

        yield data.copy()


# ============================================================
# MAVLINK BACKGROUND THREAD
# ============================================================

def telemetry_worker(loop, queue):
    """
    Permanent MAVLink worker.

    If SITL disconnects, this worker attempts to reconnect.
    """

    while True:

        connection = None

        try:

            connection = connect_to_sitl()

            for data in read_telemetry(connection):

                # ------------------------------------------------
                # Store in database
                # ------------------------------------------------

                try:
                    store_telemetry(data)

                except Exception as database_error:

                    print(
                        "Database error:",
                        database_error,
                    )

                # ------------------------------------------------
                # Send data to asyncio event loop
                # ------------------------------------------------

                asyncio.run_coroutine_threadsafe(
                    queue.put(data),
                    loop,
                )

        except Exception as error:

            print()
            print(
                "MAVLink connection error:",
                error,
            )

            print(
                "Attempting reconnect in 3 seconds..."
            )

            time.sleep(3)

        finally:

            if connection is not None:

                try:
                    connection.close()

                except Exception:
                    pass


# ============================================================
# WEBSOCKET CLIENT HANDLER
# ============================================================

async def telemetry_server(websocket):
    """
    Handle one React/WebSocket client.

    IMPORTANT:
    This function does NOT create a MAVLink connection.
    There is only one MAVLink reader for the whole application.
    """

    client_address = websocket.remote_address

    print(
        f"Frontend connected: {client_address}"
    )

    connected_clients.add(websocket)

    try:

        # --------------------------------------------------------
        # Send latest telemetry immediately
        # --------------------------------------------------------

        if latest_telemetry is not None:

            await websocket.send(
                json.dumps(latest_telemetry)
            )

        # --------------------------------------------------------
        # Keep connection alive
        # --------------------------------------------------------

        async for _ in websocket:

            pass

    except websockets.exceptions.ConnectionClosed:

        print(
            f"Frontend disconnected: {client_address}"
        )

    except Exception as error:

        print(
            f"WebSocket error: {error}"
        )

    finally:

        connected_clients.discard(websocket)


# ============================================================
# BROADCAST LOOP
# ============================================================

async def broadcast_telemetry(queue):
    """
    Broadcast telemetry received from the MAVLink worker
    to every connected React client.
    """

    global latest_telemetry

    while True:

        data = await queue.get()

        latest_telemetry = data

        message = json.dumps(data)

        disconnected = []

        for websocket in list(connected_clients):

            try:

                await websocket.send(message)

            except Exception:

                disconnected.append(websocket)

        for websocket in disconnected:

            connected_clients.discard(websocket)


# ============================================================
# MAIN
# ============================================================

async def main():

    global telemetry_loop
    global telemetry_task

    print()
    print("=" * 60)
    print("AERO-DT TELEMETRY SERVER")
    print("=" * 60)

    # ------------------------------------------------------------
    # DATABASE
    # ------------------------------------------------------------

    create_database()

    create_mission()

    print(
        f"Mission ID: {mission_id}"
    )

    # ------------------------------------------------------------
    # EVENT LOOP
    # ------------------------------------------------------------

    telemetry_loop = asyncio.get_running_loop()

    telemetry_queue = asyncio.Queue(
        maxsize=100
    )

    # ------------------------------------------------------------
    # MAVLINK THREAD
    # ------------------------------------------------------------

    telemetry_task = threading.Thread(
        target=telemetry_worker,
        args=(
            telemetry_loop,
            telemetry_queue,
        ),
        daemon=True,
    )

    telemetry_task.start()

    # ------------------------------------------------------------
    # BROADCAST TASK
    # ------------------------------------------------------------

    asyncio.create_task(
        broadcast_telemetry(
            telemetry_queue
        )
    )

    # ------------------------------------------------------------
    # WEBSOCKET SERVER
    # ------------------------------------------------------------

    print()
    print(
        f"WebSocket:"
        f" ws://{WEBSOCKET_HOST}:{WEBSOCKET_PORT}"
    )

    print(
        "Waiting for AERO-DT frontend..."
    )

    async with websockets.serve(
        telemetry_server,
        WEBSOCKET_HOST,
        WEBSOCKET_PORT,
        ping_interval=20,
        ping_timeout=20,
        close_timeout=5,
        max_queue=32,
    ):

        print()
        print("AERO-DT telemetry server running.")
        print("Telemetry logging enabled.")
        print()

        try:

            await asyncio.Future()

        finally:

            close_mission()


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":

    try:

        asyncio.run(main())

    except KeyboardInterrupt:

        print()
        print("AERO-DT server stopped.")