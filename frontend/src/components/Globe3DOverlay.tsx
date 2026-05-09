/* CesiumJS 3D tasking overlay. Lazy-loaded by App so the initial bundle is
   small. Renders the demo constellation, AOIs, and the Svalbard ground
   station against a globe. Time slider scrubs the optimization horizon. */

import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import type { ImagingRequest, ScheduledTask, ScheduleResponse, SatelliteInfo } from "../api/client";
import { colors } from "../theme/colors";

interface Props {
  satellites: SatelliteInfo[];
  schedule: ScheduleResponse | null;
  requests: ImagingRequest[];
  horizonStart: Date;
  horizonEnd: Date;
  onClose: () => void;
}

const PRIORITY_COLOR_HEX: Record<number, string> = {
  5: colors.danger,
  4: colors.warn,
  3: colors.info,
  2: colors.accent,
  1: colors.textMuted,
};

export function Globe3DOverlay({
  satellites, schedule, requests, horizonStart, horizonEnd, onClose,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const [playing, setPlaying] = useState(true);
  const [multiplier, setMultiplier] = useState(60);

  useEffect(() => {
    if (!containerRef.current) return;

    const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
    if (token) {
      Cesium.Ion.defaultAccessToken = token as string;
    }

    const viewer = new Cesium.Viewer(containerRef.current, {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      homeButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
    });
    viewer.scene.globe.enableLighting = true;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString(colors.bg);
    (viewer.cesiumWidget.creditContainer as HTMLElement).style.display = "none";
    viewerRef.current = viewer;

    // Clock setup tied to optimization horizon.
    const start = Cesium.JulianDate.fromDate(horizonStart);
    const stop = Cesium.JulianDate.fromDate(horizonEnd);
    viewer.clock.startTime = start.clone();
    viewer.clock.stopTime = stop.clone();
    viewer.clock.currentTime = start.clone();
    viewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP;
    viewer.clock.multiplier = multiplier;
    viewer.clock.shouldAnimate = true;

    // Plot ground tracks as orbit polylines + animated satellite positions.
    if (schedule) {
      satellites.forEach((sat) => {
        const track = schedule.ground_tracks[sat.sat_id] || [];
        if (track.length < 2) return;

        const sampledPos = new Cesium.SampledPositionProperty();
        const polyPositions: Cesium.Cartesian3[] = [];
        for (const pt of track) {
          const t = Cesium.JulianDate.fromDate(new Date(pt.time));
          const cart = Cesium.Cartesian3.fromDegrees(pt.lon_deg, pt.lat_deg, pt.alt_km * 1000);
          sampledPos.addSample(t, cart);
          polyPositions.push(cart);
        }
        const color = Cesium.Color.fromCssColorString(sat.color);

        viewer.entities.add({
          name: `${sat.sat_id} orbit`,
          polyline: {
            positions: polyPositions,
            material: color.withAlpha(0.55),
            width: 1.5,
            arcType: Cesium.ArcType.NONE,
          },
        });

        viewer.entities.add({
          id: sat.sat_id,
          name: sat.sat_id,
          position: sampledPos,
          point: {
            pixelSize: 12,
            color,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 1.5,
          },
          label: {
            text: sat.sat_id,
            font: "11px Inter, sans-serif",
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.fromCssColorString(colors.bg),
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -14),
          },
        });
      });
    }

    // AOI pins.
    requests.forEach((r) => {
      viewer.entities.add({
        id: `aoi-${r.request_id}`,
        position: Cesium.Cartesian3.fromDegrees(r.lon_deg, r.lat_deg),
        point: {
          pixelSize: 8,
          color: Cesium.Color.fromCssColorString(PRIORITY_COLOR_HEX[r.priority] || colors.accent),
          outlineColor: Cesium.Color.fromCssColorString(colors.bg),
          outlineWidth: 1,
        },
        label: {
          text: r.aoi_name,
          font: "10px Inter, sans-serif",
          fillColor: Cesium.Color.fromCssColorString(colors.textSecondary),
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString(colors.surfaceAlt).withAlpha(0.7),
          backgroundPadding: new Cesium.Cartesian2(6, 3),
          horizontalOrigin: Cesium.HorizontalOrigin.LEFT,
          pixelOffset: new Cesium.Cartesian2(8, 0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.5e7),
        },
      });
    });

    // Svalbard ground station with a pulsing footprint.
    viewer.entities.add({
      name: "Svalbard GS",
      position: Cesium.Cartesian3.fromDegrees(15.39, 78.23),
      point: {
        pixelSize: 14,
        color: Cesium.Color.fromCssColorString(colors.ok),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: "SVALBARD",
        font: "10px Inter, sans-serif",
        fillColor: Cesium.Color.fromCssColorString(colors.ok),
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 14),
      },
    });

    // Camera over Svalbard initially.
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(15.39, 60.0, 14_000_000),
    });

    return () => {
      try { viewer.destroy(); } catch {}
      viewerRef.current = null;
    };
  }, [satellites, schedule, requests, horizonStart, horizonEnd]);

  // Hook the playback controls.
  useEffect(() => {
    const v = viewerRef.current;
    if (!v) return;
    v.clock.shouldAnimate = playing;
    v.clock.multiplier = multiplier;
  }, [playing, multiplier]);

  return (
    <div className="fixed inset-0 z-50 bg-bg flex flex-col">
      <div className="h-12 px-5 flex items-center justify-between border-b border-border bg-surfaceAlt">
        <div className="flex items-center gap-3">
          <div className="text-sm font-semibold tracking-wide">3D Tasking View</div>
          <div className="text-[11px] text-textMuted">
            constellation · orbits · AOIs · Svalbard GS
          </div>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-border hover:bg-white/5 transition"
        >
          <X size={14} strokeWidth={1.75} />
          Exit 3D
        </button>
      </div>

      <div ref={containerRef} className="flex-1 min-h-0" />

      {/* Bottom dock */}
      <div className="h-16 border-t border-border bg-surfaceAlt px-5 flex items-center gap-4">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="h-9 w-9 rounded-lg bg-accent text-bg grid place-items-center hover:bg-accentDeep hover:text-textPrimary transition"
          title={playing ? "Pause" : "Play"}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="flex items-center gap-1">
          {[1, 60, 600, 3000].map((m) => (
            <button
              key={m}
              onClick={() => setMultiplier(m)}
              className={
                "px-3 py-1.5 text-[11px] font-medium tracking-wider rounded-lg border transition " +
                (multiplier === m
                  ? "bg-accentSoft text-accent border-accent/40"
                  : "border-border text-textSecondary hover:bg-white/5")
              }
            >
              {m === 1 ? "1×" : m === 60 ? "60×" : m === 600 ? "10m/s" : "50m/s"}
            </button>
          ))}
        </div>
        <ScrubBar viewerRef={viewerRef} horizonStart={horizonStart} horizonEnd={horizonEnd} />
      </div>
    </div>
  );
}

function ScrubBar({
  viewerRef,
  horizonStart,
  horizonEnd,
}: {
  viewerRef: React.MutableRefObject<Cesium.Viewer | null>;
  horizonStart: Date;
  horizonEnd: Date;
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const v = viewerRef.current;
    if (!v) return;
    const handler = () => {
      const total = horizonEnd.getTime() - horizonStart.getTime();
      const cur = Cesium.JulianDate.toDate(v.clock.currentTime).getTime();
      setValue(((cur - horizonStart.getTime()) / total) * 100);
    };
    v.clock.onTick.addEventListener(handler);
    return () => { try { v.clock.onTick.removeEventListener(handler); } catch {} };
  }, [horizonStart, horizonEnd, viewerRef]);

  const onSlide = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = viewerRef.current;
    if (!v) return;
    const pct = Number(e.target.value);
    setValue(pct);
    const total = horizonEnd.getTime() - horizonStart.getTime();
    const ms = horizonStart.getTime() + (pct / 100) * total;
    v.clock.currentTime = Cesium.JulianDate.fromDate(new Date(ms));
  };

  const formatted = (() => {
    const v = viewerRef.current;
    if (!v) return "—";
    return Cesium.JulianDate.toIso8601(v.clock.currentTime).slice(0, 19) + "Z";
  })();

  return (
    <div className="flex-1 flex items-center gap-3">
      <input
        type="range"
        min={0}
        max={100}
        step={0.1}
        value={value}
        onChange={onSlide}
        className="flex-1 accent-accent"
      />
      <div className="text-[11px] text-textSecondary font-mono w-44 text-right">{formatted}</div>
    </div>
  );
}
