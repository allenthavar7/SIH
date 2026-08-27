import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  OrbitControls,
  Environment,
  ContactShadows,
} from "@react-three/drei";
import * as THREE from "three";

function Wing({ side }) {
  const direction = side === "left" ? -1 : 1;

  return (
    <group position={[0, 0, direction * 0.35]}>
      {/* Main wing */}
      <mesh
        position={[0.2, 0, direction * 2.1]}
        rotation={[0, 0, direction * 0.03]}
      >
        <boxGeometry args={[4.2, 0.12, 2.8]} />
        <meshStandardMaterial
          color="#596771"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Wing tip */}
      <mesh
        position={[-1.5, 0.02, direction * 3.2]}
        rotation={[0, 0, direction * 0.15]}
      >
        <boxGeometry args={[2.2, 0.1, 0.7]} />
        <meshStandardMaterial
          color="#45525c"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Wing detail */}
      <mesh position={[1.1, 0.08, direction * 2.3]}>
        <boxGeometry args={[1.7, 0.05, 0.08]} />
        <meshStandardMaterial
          color="#8c9aa3"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function Tail() {
  return (
    <group position={[-3.7, 0, 0]}>
      {/* Horizontal stabilizers */}
      <mesh position={[0, 0, 1.1]}>
        <boxGeometry args={[1.8, 0.1, 1.3]} />
        <meshStandardMaterial
          color="#53616b"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      <mesh position={[0, 0, -1.1]}>
        <boxGeometry args={[1.8, 0.1, 1.3]} />
        <meshStandardMaterial
          color="#53616b"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Vertical stabilizer */}
      <mesh
        position={[-0.2, 0.7, 0]}
        rotation={[0, 0, -0.15]}
      >
        <boxGeometry args={[1.8, 1.5, 0.15]} />
        <meshStandardMaterial
          color="#46535d"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

function Propeller({ rotation }) {
  return (
    <group
      position={[4.55, 0, 0]}
      rotation={[0, Math.PI / 2, 0]}
    >
      {/* Hub */}
      <mesh>
        <sphereGeometry args={[0.28, 24, 16]} />
        <meshStandardMaterial
          color="#b9c2c8"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Propeller blade 1 */}
      <mesh rotation={[0, 0, rotation]}>
        <boxGeometry args={[0.12, 3.1, 0.12]} />
        <meshStandardMaterial
          color="#303a42"
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>

      {/* Propeller blade 2 */}
      <mesh rotation={[0, 0, rotation + Math.PI / 2]}>
        <boxGeometry args={[0.12, 3.1, 0.12]} />
        <meshStandardMaterial
          color="#303a42"
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function Engine({ onSelect }) {
  return (
    <group
      position={[3.7, 0, 0]}
      onClick={onSelect}
    >
      {/* Engine housing */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.7, 0.85, 1.5, 32]} />
        <meshStandardMaterial
          color="#343f47"
          metalness={0.85}
          roughness={0.22}
        />
      </mesh>

      {/* Engine ring */}
      <mesh
        position={[0.8, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <torusGeometry args={[0.68, 0.08, 16, 32]} />
        <meshStandardMaterial
          color="#9aa5ac"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Engine center */}
      <mesh position={[0.8, 0, 0]}>
        <sphereGeometry args={[0.25, 24, 16]} />
        <meshStandardMaterial
          color="#20282e"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function UAVModel({ telemetry, onEngineSelect }) {
  const aircraftRef = useRef();

  useFrame(() => {
    if (!aircraftRef.current || !telemetry) {
      return;
    }

    /*
     * ArduPilot attitude:
     *
     * roll  = degrees
     * pitch = degrees
     * yaw   = degrees
     */

    const roll = THREE.MathUtils.degToRad(
      telemetry.roll ?? 0
    );

    const pitch = THREE.MathUtils.degToRad(
      telemetry.pitch ?? 0
    );

    const yaw = THREE.MathUtils.degToRad(
      telemetry.yaw ?? 0
    );

    /*
     * Apply the live aircraft attitude.
     */
    aircraftRef.current.rotation.x = pitch;
    aircraftRef.current.rotation.y = yaw;
    aircraftRef.current.rotation.z = roll;
  });

  return (
    <group ref={aircraftRef}>

      {/* ================= FUSELAGE ================= */}

      <mesh scale={[4.5, 0.55, 0.55]}>
        <sphereGeometry args={[1, 48, 24]} />
        <meshStandardMaterial
          color="#89959d"
          metalness={0.75}
          roughness={0.28}
        />
      </mesh>

      {/* Nose */}
      <mesh
        position={[4.0, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <coneGeometry args={[0.55, 1.3, 32]} />
        <meshStandardMaterial
          color="#697780"
          metalness={0.75}
          roughness={0.28}
        />
      </mesh>

      {/* Cockpit / sensor dome */}
      <mesh position={[1.7, 0.42, 0]}>
        <sphereGeometry args={[0.38, 32, 16]} />
        <meshStandardMaterial
          color="#202c35"
          metalness={0.4}
          roughness={0.15}
        />
      </mesh>

      {/* Belly */}
      <mesh position={[-0.2, -0.45, 0]}>
        <boxGeometry args={[2.3, 0.25, 0.7]} />
        <meshStandardMaterial
          color="#3e4b54"
          metalness={0.6}
          roughness={0.35}
        />
      </mesh>

      {/* ================= WINGS ================= */}

      <Wing side="left" />
      <Wing side="right" />

      {/* ================= TAIL ================= */}

      <Tail />

      {/* ================= ENGINE ================= */}

      <Engine onSelect={onEngineSelect} />

      {/* ================= PROPELLER ================= */}

      <Propeller rotation={0.15} />

    </group>
  );
}

export default function UAVScene({
  telemetry,
  onEngineSelect,
}) {
  return (
    <Canvas
      camera={{
        position: [10, 5, 10],
        fov: 45,
      }}
    >
      <color
        attach="background"
        args={["#071019"]}
      />

      <ambientLight intensity={1.3} />

      <directionalLight
        position={[8, 10, 8]}
        intensity={2.5}
      />

      <directionalLight
        position={[-8, 4, -5]}
        intensity={1}
      />

      <Environment preset="city" />

      <gridHelper
        args={[30, 30, "#26343e", "#111820"]}
      />

      {/* IMPORTANT: telemetry is passed here */}
      <UAVModel
        telemetry={telemetry}
        onEngineSelect={onEngineSelect}
      />

      <ContactShadows
        position={[0, -1, 0]}
        opacity={0.35}
        scale={15}
        blur={2}
      />

      <OrbitControls
        enablePan={false}
        minDistance={6}
        maxDistance={20}
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  );
}