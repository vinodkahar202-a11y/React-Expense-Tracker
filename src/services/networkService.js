import NetInfo from '@react-native-community/netinfo';

export function subscribeNetwork(callback) {
  return NetInfo.addEventListener(state => {
    callback(Boolean(state.isConnected && state.isInternetReachable !== false));
  });
}

export async function isNetworkAvailable() {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}
