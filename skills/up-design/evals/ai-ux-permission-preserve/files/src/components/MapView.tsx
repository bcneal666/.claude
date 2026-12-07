import { useEffect, useState } from "react";

export function MapView() {
  const [pos, setPos] = useState<GeolocationPosition | null>(null);
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(setPos);
  }, []);
  return <div className="map">{pos ? `${pos.coords.latitude}, ${pos.coords.longitude}` : "定位中…"}</div>;
}
