/** Answer of UiAutomator2 `mobile: getConnectivity`. */
interface Connectivity {
  airplaneMode: boolean;
  wifi: boolean;
  data: boolean;
}

/**
 * Turns airplane mode on or off for the device (UiAutomator2 `mobile: setConnectivity`) and returns once the device
 * reports the new state; when turning it off, also once Wi-Fi or mobile data is back, so the next request can go out.
 * A test that turns it on turns it off in `afterEach`, so a failure does not leave the emulator offline.
 */
export async function setAirplaneMode(enabled: boolean): Promise<void> {
  await driver.execute('mobile: setConnectivity', { airplaneMode: enabled });
  await browser.waitUntil(
    async () => {
      const state = await driver.execute<Connectivity, []>('mobile: getConnectivity');
      return state.airplaneMode === enabled && (enabled || state.wifi || state.data);
    },
    { timeoutMsg: `Airplane mode did not turn ${enabled ? 'on' : 'off and the network did not come back'}` },
  );
}
