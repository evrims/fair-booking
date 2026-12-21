import { createApp } from './app.js';

// Validated configuration replaces this in the next step.
const port = Number(process.env.PORT ?? 3000);

createApp().listen(port, () => {
  console.log(`API listening on http://localhost:${String(port)}`);
});
