import { createApp } from './app.js';
import { ConfigError, loadConfig, type Config } from './config.js';

let config: Config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${String(config.port)} (${config.nodeEnv})`);
});
