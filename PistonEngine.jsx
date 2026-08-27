import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment } from "@react-three/drei";
import { useRef } from "react";


function Cylinder({ position }) {
  return (
    <group position={position}>

      {/* CYLINDER BODY */}
      <mesh>
        <cylinderGeometry args={[0.65, 0.72, 1.5, 32]} />
        <meshStandardMaterial
          color="red"
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      {/* FINS */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          position={[0, -0.6 + i * 0.22, 0]}
        >
          <torusGeometry args={[0.7, 0.055, 12, 32]} />
          <meshStandardMaterial
            color="#89949b"
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* CYLINDER HEAD */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.72, 0.62, 0.25, 32]} />
        <meshStandardMaterial
          color="#68737a"
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      {/* SPARK PLUG */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.35, 16]} />
        <meshStandardMaterial
          color="#d4d8da"
          metalness={0.9}
          roughness={0.15}
        />
      </mesh>

    </group>
  );
}


function Crankshaft() {

  const ref = useRef();

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.x += delta * 4;
    }
  });

  return (
    <group ref={ref}>

      {/* MAIN SHAFT */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 4.8, 32]} />
        <meshStandardMaterial
          color="#b8c0c5"
          metalness={0.95}
          roughness={0.15}
        />
      </mesh>

      {/* CRANK WEIGHTS */}
      {[-1.5, 0, 1.5].map((x, i) => (
        <mesh
          key={i}
          position={[x, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.38, 0.38, 0.28, 32]} />

          <meshStandardMaterial
            color="#3b454b"
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      ))}

    </group>
  );
}


function ConnectingRod({ position }) {

  return (
    <group position={position}>

      <mesh>
        <boxGeometry args={[0.18, 1.7, 0.18]} />

        <meshStandardMaterial
          color="#c0c7ca"
          metalness={0.9}
          roughness={0.18}
        />
      </mesh>

      <mesh position={[0, -0.85, 0]}>
        <sphereGeometry args={[0.22, 24, 16]} />

        <meshStandardMaterial
          color="#8d979d"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

    </group>
  );
}


function EngineModel() {

  const engineRef = useRef();

  return (
  <group
    ref={engineRef}
    scale={1.6}
    position={[0, 0, 0]}
  >

    {/* Engine crankcase */}
    <mesh position={[0, -1.2, 0]}>
      <boxGeometry args={[5.2, 1.4, 2]} />
      <meshStandardMaterial
        color="#252e34"
        metalness={0.85}
        roughness={0.25}
      />
    </mesh>

    {/* Cylinders */}
    <Cylinder position={[-1.6, -2.5, 0]} />
    <Cylinder position={[0, -2.5, 0]} />
    <Cylinder position={[1.6, -2.5, 0]} />


      {/* =====================================
          CONNECTING RODS
         ===================================== */}

      <ConnectingRod
        position={[-1.6, -0.7, 0]}
      />

      <ConnectingRod
        position={[0, -0.7, 0]}
      />

      <ConnectingRod
        position={[1.6, -0.7, 0]}
      />


      {/* =====================================
          CRANKSHAFT
         ===================================== */}

      <Crankshaft />


      {/* =====================================
          FRONT SHAFT
         ===================================== */}

      <mesh
        position={[3.1, -1.2, 0]}
        rotation={[0, 0, Math.PI / 2]}
      >

        <cylinderGeometry
          args={[0.28, 0.28, 1.2, 32]}
        />

        <meshStandardMaterial
          color="#c7ced1"
          metalness={0.95}
          roughness={0.15}
        />

      </mesh>


      {/* =====================================
          OIL FILTER
         ===================================== */}

      <mesh
        position={[1.8, -1.9, 0]}
      >

        <cylinderGeometry
          args={[0.32, 0.32, 0.7, 32]}
        />

        <meshStandardMaterial
          color="#155b87"
          metalness={0.6}
          roughness={0.25}
        />

      </mesh>


      {/* =====================================
          EXHAUST
         ===================================== */}

      {[-1.6, 0, 1.6].map((x, i) => (

        <mesh
          key={i}
          position={[x, -0.1, 0.9]}
          rotation={[Math.PI / 2, 0, 0]}
        >

          <torusGeometry
            args={[0.45, 0.08, 16, 32]}
          />

          <meshStandardMaterial
            color="#9b5b32"
            metalness={0.8}
            roughness={0.25}
          />

        </mesh>

      ))}

    </group>
  );
}


export default function PistonEngine({ rotating = false }) {

  return (

    <Canvas

      camera={{
        position: [8, 5, 14],
        fov: 45,
        near: 0.1,
        far: 1000
      }}

    >

      {/* BACKGROUND */}

      <color
        attach="background"
        args={["#071019"]}
      />


      {/* LIGHTING */}

      <ambientLight intensity={1.5} />

      <directionalLight
        position={[6, 8, 6]}
        intensity={3}
      />

      <directionalLight
        position={[-6, 4, -6]}
        intensity={1.5}
      />


      <Environment preset="city" />


      {/* GROUND */}

      <gridHelper
        args={[
          20,
          20,
          "#26343e",
          "#111820"
        ]}
        position={[0, -3, 0]}
      />


      {/* ENGINE */}

      <EngineModel />


      {/* CONTROLS */}

      <OrbitControls

        enablePan={false}

        minDistance={8}

        maxDistance={22}

        enableDamping

        dampingFactor={0.08}

        target={[0, -0.5, 0]}

      />

    </Canvas>

  );
}