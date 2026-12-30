/**
 * Batch-onboard the 20 Brazilian slots domains to Cloudflare.
 *
 * Required environment variables
 *   CF_API_TOKEN   API token with Zone:Read, Zone:Edit and DNS:Edit
 *   CF_ACCOUNT_ID  destination Cloudflare account id
 *
 * Optional
 *   CF_TARGET_IP   if set, create/update proxied A records at @ and www
 *   CF_PROXY       true or false, defaults to true when CF_TARGET_IP is set
 *
 * This script never writes the API token to disk or to its output.
 */

const DOMAINS = [
  'girodoslots777.com.br', 'slotbrasil777.com.br', 'rodadas777.com.br',
  'jogatina777.com.br', 'premios777.com.br', 'cassinobr777.com.br',
  'jackpotbr777.com.br', 'maquinas777.com.br', 'girorapido777.com.br',
  'jogomestre777.com.br', 'slotmania777.com.br', 'sortebrasil777.com.br',
  'jogofeliz777.com.br', 'giropremiado777.com.br', 'arena777.com.br',
  'placar777.com.br', 'roletabr777.com.br', 'mundoslot777.com.br',
  'jogobr777.com.br', 'premioalto777.com.br',
];

const token = process.env.CF_API_TOKEN;
const accountId = process.env.CF_ACCOUNT_ID;
if (!token || !accountId) {
  throw new Error('Set CF_API_TOKEN and CF_ACCOUNT_ID in the local environment first.');
}

const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

async function cf(path, options = {}) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success === false) {
    const detail = body?.errors?.map((item) => item.message).join('; ') || response.statusText;
    throw new Error(`${response.status} ${detail}`);
  }
  return body;
}

async function ensureZone(domain) {
  const listed = await cf(`/zones?name=${encodeURIComponent(domain)}&per_page=50`);
  let zone = listed.result?.find((item) => item.name === domain);
  let action = 'existing';
  if (!zone) {
    const created = await cf('/zones', {
      method: 'POST',
      body: JSON.stringify({ name: domain, account: { id: accountId }, jump_start: false }),
    });
    zone = created.result;
    action = 'created';
  }

  const targetIp = process.env.CF_TARGET_IP;
  if (targetIp) {
    const proxied = !/^false$/i.test(process.env.CF_PROXY || 'true');
    const records = await cf(`/zones/${zone.id}/dns_records?type=A&per_page=100`);
    for (const name of [domain, `www.${domain}`]) {
      const current = records.result?.find((record) => record.name === name);
      const payload = { type: 'A', name, content: targetIp, ttl: 1, proxied };
      if (current) {
        await cf(`/zones/${zone.id}/dns_records/${current.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await cf(`/zones/${zone.id}/dns_records`, { method: 'POST', body: JSON.stringify(payload) });
      }
    }
  }
  return { domain, action, status: zone.status, zoneId: zone.id, nameServers: zone.name_servers || [] };
}

const verification = await cf('/user/tokens/verify');
console.log(`token_status\t${verification.result?.status || 'unknown'}`);
for (const domain of DOMAINS) {
  try {
    const result = await ensureZone(domain);
    console.log([result.domain, result.action, result.status, result.zoneId, result.nameServers.join(',')].join('\t'));
  } catch (error) {
    console.log(`${domain}\terror\t${String(error.message).replace(/[\t\r\n]+/g, ' ')}`);
  }
}
