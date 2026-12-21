import { createApp } from './app.js';
import { ConfigError, loadConfig, type Config } from './config.js';
import { createLogger } from './logger.js';

let config: Config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    // No logger yet: its level comes from the config.
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const logger = createLogger(config);

createApp({ config, logger }).listen(config.port, () => {
  logger.info({ port: config.port, nodeEnv: config.nodeEnv }, 'API listening');
});
