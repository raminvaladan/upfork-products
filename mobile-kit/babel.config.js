// babel-preset-expo adds the worklets plugin Reanimated 4 needs.
module.exports = function (api) {
  api.cache(true);
  return { presets: ['babel-preset-expo'] };
};
