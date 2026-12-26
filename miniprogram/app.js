const { createClient } = require('./lib/api');
const { apiOrigin } = require('./runtime');

App({
  onLaunch() {
    this.client = createClient(wx, apiOrigin);
    this.client.primeSession();
  }
});
