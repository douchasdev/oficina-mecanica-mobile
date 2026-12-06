module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Necessário para o react-native-reanimated (deve ser o último plugin).
    plugins: ['react-native-worklets/plugin'],
  };
};
