import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { FallenCrewEntry } from "../../engine/hardcoreStakes";

function buildMemorialPlaqueTexture(fallen: FallenCrewEntry[], vengeanceActive: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#181512";
    ctx.fillRect(0, 0, 512, 256);

    // Brushed gold border frame
    ctx.strokeStyle = vengeanceActive ? "#f59e0b" : "#b88a38";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = vengeanceActive ? "#fde68a" : "#e5c17b";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("EMPYR · FALLEN MEMORIAL WALL", 256, 48);

    ctx.fillStyle = vengeanceActive ? "#ef4444" : "#9ca3af";
    ctx.font = "bold 14px monospace";
    ctx.fillText(
      vengeanceActive ? "VENGEANCE ACTIVE · +15% ATTACK POWER" : "IN MEMORY OF LOYAL SOLDIERS",
      256,
      74
    );

    ctx.strokeStyle = "#443828";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 88);
    ctx.lineTo(470, 88);
    ctx.stroke();

    if (fallen.length === 0) {
      ctx.fillStyle = "#78716c";
      ctx.font = "italic 18px serif";
      ctx.fillText("No soldiers lost — May the syndicate stand unbroken.", 256, 158);
    } else {
      ctx.textAlign = "left";
      fallen.slice(0, 5).forEach((entry, idx) => {
        const y = 120 + idx * 25;
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 16px monospace";
        ctx.fillText(`★ ${entry.name.toUpperCase()} (LV${entry.lvl})`, 36, y);
        ctx.fillStyle = "#a8a29e";
        ctx.font = "13px monospace";
        ctx.fillText(entry.cause.slice(0, 26), 270, y);
      });
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Diegetic 3D stone & gold Fallen Crew Memorial Wall monument placed in the Mansion Courtyard.
 * Composite multi-part structure: plinth, basalt stele, gold cornice & side pillars,
 * procedural inscribed plaque, and ceremonial lantern bowls.
 */
export const MansionMemorialWall3D = memo(function MansionMemorialWall3D({
  fallen = [],
  vengeanceActive = false,
  position = [0, 0, -6.4],
  onClick,
}: {
  fallen?: FallenCrewEntry[];
  vengeanceActive?: boolean;
  position?: [number, number, number];
  onClick?: () => void;
}) {
  const plaqueTex = useMemo(
    () => buildMemorialPlaqueTexture(fallen, vengeanceActive),
    [fallen, vengeanceActive]
  );

  useEffect(() => {
    return () => {
      plaqueTex.dispose();
    };
  }, [plaqueTex]);

  return (
    <group
      name="mansion-memorial-wall-3d"
      position={position}
      onClick={(e) => {
        if ((e.delta || 0) > 14) return;
        e.stopPropagation();
        onClick?.();
      }}
    >
      {/* Stone base plinth */}
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[3.6, 0.32, 0.95]} />
        <meshStandardMaterial color="#3b3630" roughness={0.88} metalness={0.08} />
      </mesh>
      {/* Main dark basalt stele */}
      <mesh position={[0, 1.15, -0.05]}>
        <boxGeometry args={[3.1, 1.72, 0.42]} />
        <meshStandardMaterial color="#1f1d1b" roughness={0.62} metalness={0.18} />
      </mesh>
      {/* Brushed gold top cornice & flanking pillars */}
      <mesh position={[0, 2.08, -0.05]}>
        <boxGeometry args={[3.35, 0.16, 0.56]} />
        <meshStandardMaterial color={vengeanceActive ? "#f59e0b" : "#c59b43"} roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[-1.62, 1.12, 0.02]}>
        <boxGeometry args={[0.24, 1.85, 0.52]} />
        <meshStandardMaterial color="#c59b43" roughness={0.32} metalness={0.8} />
      </mesh>
      <mesh position={[1.62, 1.12, 0.02]}>
        <boxGeometry args={[0.24, 1.85, 0.52]} />
        <meshStandardMaterial color="#c59b43" roughness={0.32} metalness={0.8} />
      </mesh>
      {/* Engraved procedural plaque */}
      <mesh position={[0, 1.18, 0.17]}>
        <planeGeometry args={[2.75, 1.38]} />
        <meshStandardMaterial map={plaqueTex} roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Flanking ceremonial gold flame bowls */}
      {[-1.25, 1.25].map((lx, idx) => (
        <group key={idx} position={[lx, 0.36, 0.34]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.16, 0.11, 0.24, 8]} />
            <meshStandardMaterial color="#a16207" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <coneGeometry args={[0.11, 0.28, 7]} />
            <meshBasicMaterial color={vengeanceActive ? "#ef4444" : "#f59e0b"} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

export default MansionMemorialWall3D;
