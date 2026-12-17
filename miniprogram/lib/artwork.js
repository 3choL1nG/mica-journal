const { drinkArtwork, referenceArtwork, iconNames } = require('./mica-kit');

function assetPath(kind) {
  return '/assets/drinks/' + kind + '.png';
}

function stockArtwork(value) {
  const kind = drinkArtwork(value);
  return (Object.prototype.hasOwnProperty.call(iconNames, kind) ? '' : getApp().client.assetOrigin) + assetPath(kind);
}

function canvasImage(source, fallback) {
  if (!source || source.startsWith('/')) return Promise.resolve(source);
  return new Promise((resolve) => wx.getImageInfo({
    src: source,
    success: ({ path }) => resolve(path || fallback),
    fail: () => resolve(fallback)
  }));
}

function canvasArtwork(value) {
  return canvasImage(stockArtwork(value), assetPath(referenceArtwork(value)));
}

function canvasBrand(mark) {
  return mark?.remoteImage ? canvasImage(getApp().client.assetOrigin + mark.image, '') :
    mark?.miniImage || mark?.image?.replace(/\.svg$/, '.png') || '';
}

module.exports = { stockArtwork, canvasArtwork, canvasBrand };
