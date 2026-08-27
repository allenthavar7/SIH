// src/components/EngineScroll.jsx

import { useEffect, useRef, useState } from "react";
import "./EngineScroll.css";

const PARTS = [
  {
    title: "COMPLETE ENGINE",
    description:
      "Explore the complete propulsion system and understand how the major engine components work together.",
  },
  {
    title: "PISTON CYLINDERS",
    description:
      "The cylinders are where combustion takes place and power is generated.",
  },
  {
    title: "CONNECTING RODS",
    description:
      "Connecting rods transfer the piston's movement to the crankshaft.",
  },
  {
    title: "CRANKSHAFT",
    description:
      "The crankshaft converts the piston's up-and-down motion into rotational motion.",
  },
  {
    title: "EXHAUST SYSTEM",
    description:
      "The exhaust system carries combustion gases away from the engine.",
  },
  {
    title: "OIL SYSTEM",
    description:
      "The oil system lubricates and cools important engine components.",
  },
  {
    title: "ENGINE DIAGNOSTICS",
    description:
      "Engine telemetry is continuously monitored to detect abnormal conditions and estimate engine health.",
  },
];

export default function EngineScroll() {
  const frameRef = useRef(null);
  const modelRef = useRef(null);
  const infoRef = useRef(null);
  const animationFrame = useRef(null);

  const [activePart, setActivePart] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;

    if (!frame) return;

    const update = () => {
      const maxScroll =
        frame.scrollHeight - frame.clientHeight;

      if (maxScroll <= 0) {
        animationFrame.current =
          requestAnimationFrame(update);
        return;
      }

      const progress = Math.max(
        0,
        Math.min(1, frame.scrollTop / maxScroll)
      );

      /*
       * 7 PARTS
       */
      const stage = Math.min(
        PARTS.length - 1,
        Math.floor(progress * PARTS.length)
      );

      setActivePart((previous) => {
        if (previous !== stage) {
          return stage;
        }

        return previous;
      });

      /*
       * SUBTLE ENGINE MOVEMENT
       *
       * No 360° rotation.
       */
      const rotation =
        Math.sin(progress * Math.PI) * 4;

      const scale =
        0.90 +
        Math.sin(progress * Math.PI) * 0.07;

      const moveY =
        Math.sin(progress * Math.PI) * -8;

      if (modelRef.current) {
        modelRef.current.style.transform = `
          translate3d(0, ${moveY}px, 0)
          rotateY(${rotation}deg)
          scale(${scale})
        `;
      }

      /*
       * INFORMATION PANEL MOVEMENT
       */
      const infoMove =
        Math.sin(progress * Math.PI) * -8;

      if (infoRef.current) {
        infoRef.current.style.transform = `
          translate3d(0, ${infoMove}px, 0)
        `;
      }

      animationFrame.current =
        requestAnimationFrame(update);
    };

    animationFrame.current =
      requestAnimationFrame(update);

    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, []);

  return (
    <div
      className="engine-scroll-frame"
      ref={frameRef}
    >
      <section className="engine-scroll">

        <div className="engine-sticky">

          {/* =========================================
              ENGINE
          ========================================= */}

          <div className="engine-model">

            <div
              ref={modelRef}
              className={`engine-model-inner active-part-${activePart}`}
            >

              <div className="engine-block">

                {/* CYLINDERS */}

                <div className="cylinder cylinder-1">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="cylinder cylinder-2">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="cylinder cylinder-3">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                {/* CONNECTING RODS */}

                <div className="connecting-rod rod-1"></div>
                <div className="connecting-rod rod-2"></div>
                <div className="connecting-rod rod-3"></div>

                {/* CRANKSHAFT */}

                <div className="crankshaft">
                  <div></div>
                  <div></div>
                  <div></div>
                </div>

                {/* OIL */}

                <div className="oil-filter"></div>

                {/* EXHAUST */}

                <div className="exhaust exhaust-1"></div>
                <div className="exhaust exhaust-2"></div>
                <div className="exhaust exhaust-3"></div>

              </div>

            </div>
          </div>


          {/* =========================================
              ACTIVE PART LABEL
          ========================================= */}

          <div className="engine-part-label">

            <div className="part-label-line"></div>

            <div className="part-label-content">

              <span className="part-label-number">
                {String(activePart + 1).padStart(2, "0")}
              </span>

              <strong>
                {PARTS[activePart].title}
              </strong>

              <small>
                ACTIVE COMPONENT
              </small>

            </div>

          </div>


          {/* =========================================
              INFORMATION PANEL
          ========================================= */}

          <div className="engine-info">

            <div
              ref={infoRef}
              className="engine-info-inner"
            >

              <div className="engine-number">
                {String(activePart + 1).padStart(2, "0")}
              </div>

              <h2>
                {PARTS[activePart].title}
              </h2>

              <p>
                {PARTS[activePart].description}
              </p>

              <div className="engine-progress">

                {PARTS.map((_, index) => (
                  <span
                    key={index}
                    className={
                      index === activePart
                        ? "active"
                        : ""
                    }
                  />
                ))}

              </div>

              <div className="scroll-hint">
                {activePart === PARTS.length - 1
                  ? "END OF ENGINE EXPERIENCE"
                  : "SCROLL TO EXPLORE"}
              </div>

            </div>

          </div>

        </div>
      </section>
    </div>
  );
}
