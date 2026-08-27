import asyncio
import json

import websockets
from pymavlink import mavutil


# ============================================================
# CONFIGURATION
# ============================================================

MAVLINK_CONNECTION = "tcp:127.0.0.1:5762"

WEBSOCKET_HOST = "127.0.0.1"
WEBSOCKET_PORT = 8765


# ============================================================
# CONNECT TO ARDUPILOT SITL
# ============================================================

def connect_to_sitl():
    print(f"Connecting to ArduPlane SITL on {MAVLINK_CONNECTION}...")

    connection = mavutil.mavlink_connection(
        MAVLINK_CONNECTION
    )

    print("Waiting for heartbeat...")

    connection.wait_heartbeat()

    print(
        f"Connected to system {connection.target_system}, "
        f"component {connection.target_component}"
    )

    return connection


# ============================================================
# READ MAVLINK TELEMETRY
# ============================================================

def read_telemetry(connection):

    data = {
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

    while True:

        message = connection.recv_match(
            type=[
                "GLOBAL_POSITION_INT",
                "VFR_HUD",
                "ATTITUDE",
                "SYS_STATUS",
            ],
            blocking=True,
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

            data["altitude"] = (
                message.relative_alt / 1000.0
            )

        # ----------------------------------------------------
        # SPEED / HEADING / THROTTLE
        # ----------------------------------------------------

        elif message_type == "VFR_HUD":

            data["airspeed"] = message.airspeed

            data["groundSpeed"] = message.groundspeed

            data["heading"] = message.heading

            data["throttle"] = message.throttle

        # ----------------------------------------------------
        # ATTITUDE
        # ----------------------------------------------------

        elif message_type == "ATTITUDE":

            radians_to_degrees = 57.295779513

            data["roll"] = (
                message.roll * radians_to_degrees
            )

            data["pitch"] = (
                message.pitch * radians_to_degrees
            )

            data["yaw"] = (
                message.yaw * radians_to_degrees
            )

        # ----------------------------------------------------
        # BATTERY
        # ----------------------------------------------------

        elif message_type == "SYS_STATUS":

            if message.voltage_battery != 65535:

                data["batteryVoltage"] = (
                    message.voltage_battery / 1000.0
                )

            data["batteryRemaining"] = (
                message.battery_remaining
            )

        # Send a copy so the generator maintains its own state
        yield data.copy()


# ============================================================
# WEBSOCKET TELEMETRY SERVER
# ============================================================

async def telemetry_server(websocket):

    print("AERO-DT client connected")

    connection = connect_to_sitl()

    try:

        for data in read_telemetry(connection):

            await websocket.send(
                json.dumps(data)
            )

            await asyncio.sleep(0.05)

    except websockets.exceptions.ConnectionClosed:

        print("AERO-DT client disconnected")


# ============================================================
# START SERVER
# ============================================================

async def main():

    print(
        f"Starting AERO-DT telemetry server on "
        f"ws://{WEBSOCKET_HOST}:{WEBSOCKET_PORT}"
    )

    async with websockets.serve(
        telemetry_server,
        WEBSOCKET_HOST,
        WEBSOCKET_PORT,
    ):

        print("Telemetry server is running.")

        print(
            "Waiting for AERO-DT frontend..."
        )

        await asyncio.Future()


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":

    asyncio.run(main())