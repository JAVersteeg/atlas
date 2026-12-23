const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Native build output at the root holds no JS; crawling it makes the watcher time out on Windows.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ignored = ['android', 'ios', 'dist', '.gradle', 'supabase'].map(
  (dir) => new RegExp(`^${escape(path.join(__dirname, dir))}[\\\\/].*`),
);
const existing = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  ...ignored,
];

// NativeWind's rem is 14 on native; 16 makes the spacing classes the dp they read as (h-11 = 44).
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
