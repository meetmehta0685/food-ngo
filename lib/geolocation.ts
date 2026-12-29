/** The device's position, or an Error whose message can be shown to the user. */
export function currentPosition() {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? "Allow location access and try again."
              : "Could not read your location. Try again.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 3_000 },
    )
  })
}
