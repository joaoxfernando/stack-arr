const selectedIds = new Set(
  SERVICES_CATALOG.filter(s => s.defaultSelected).map(s => s.id)
);

const els = {
  puid: document.getElementById("puid"),
  pgid: document.getElementById("pgid"),
  tz: document.getElementById("tz"),
  networkName: document.getElementById("networkName"),
  configPath: document.getElementById("configPath"),
  dataPath: document.getElementById("dataPath"),
  domainPreset: document.getElementById("domainPreset"),
  domainBase: document.getElementById("domainBase"),
  servicesContainer: document.getElementById("servicesContainer"),
  alertsContainer: document.getElementById("alertsContainer"),
  yamlOutput: document.getElementById("yamlOutput"),
  mkdirOutput: document.getElementById("mkdirOutput"),
  nginxOutput: document.getElementById("nginxOutput"),
  copyYamlBtn: document.getElementById("copyYamlBtn"),
  downloadYamlBtn: document.getElementById("downloadYamlBtn"),
  copyMkdirBtn: document.getElementById("copyMkdirBtn"),
  copyNginxBtn: document.getElementById("copyNginxBtn"),
  downloadNginxBtn: document.getElementById("downloadNginxBtn"),
  domainPreviewText: document.getElementById("domainPreviewText"),
};

function getVars() {
  return {
    puid: els.puid.value.trim() || "1000",
    pgid: els.pgid.value.trim() || "1000",
    tz: els.tz.value.trim() || "America/Sao_Paulo",
    networkName: els.networkName.value.trim() || "media_net",
    configPath: (els.configPath.value.trim() || "./config").replace(/\/+$/, ""),
    dataPath: (els.dataPath.value.trim() || "/data").replace(/\/+$/, "")
  };
}

function replaceVars(text, vars) {
  return text
    .replaceAll("{{PUID}}", vars.puid)
    .replaceAll("{{PGID}}", vars.pgid)
    .replaceAll("{{TZ}}", vars.tz)
    .replaceAll("{{CONFIG_PATH}}", vars.configPath)
    .replaceAll("{{DATA_PATH}}", vars.dataPath);
}

function parseHostPort(portMapping) {
  const clean = String(portMapping).split("/")[0];
  const parts = clean.split(":");
  const proto = String(portMapping).includes("/") ? portMapping.split("/")[1] : "tcp";
  const hostPort = parts.length === 1 ? parts[0] : parts[parts.length - 2];
  return `${hostPort}/${proto}`;
}

function buildRoutingPlan(selectedServices) {
  const vpnGateway = selectedServices.find(s => s.isVpnGateway);
  const routeByServiceId = {};
  const vpnPortsSet = new Set();
  const vpnRoutedNames = [];

  for (const service of selectedServices) {
    if (vpnGateway && service.vpnEligible) {
      routeByServiceId[service.id] = {
        mode: "vpn",
        gatewayId: vpnGateway.id
      };
      vpnRoutedNames.push(service.name);
      (service.vpnPorts || []).forEach(p => vpnPortsSet.add(p));
    } else {
      routeByServiceId[service.id] = { mode: "direct" };
    }
  }

  return {
    vpnGateway,
    routeByServiceId,
    vpnPorts: Array.from(vpnPortsSet),
    vpnRoutedNames
  };
}

function detectPortConflicts(selectedServices, routing) {
  const usage = new Map();

  for (const service of selectedServices) {
    const route = routing.routeByServiceId[service.id];
    if (route?.mode === "vpn") continue;

    const ports = service.isVpnGateway ? routing.vpnPorts : (service.ports || []);
    for (const mapping of ports) {
      const key = parseHostPort(mapping);
      if (!usage.has(key)) usage.set(key, []);
      usage.get(key).push(service.name);
    }
  }

  const conflicts = [];
  for (const [portKey, owners] of usage.entries()) {
    const uniqueOwners = Array.from(new Set(owners));
    if (uniqueOwners.length > 1) {
      conflicts.push(`Porta de host ${portKey} em conflito entre: ${uniqueOwners.join(", ")}.`);
    }
  }
  return conflicts;
}

function generateCompose(selectedServices, vars, routing) {
  if (selectedServices.length === 0) {
    return "# Selecione ao menos um serviço para gerar o docker-compose.yml";
  }

  const selectedIdsSet = new Set(selectedServices.map(s => s.id));
  let yaml = `services:\n`;

  for (const service of selectedServices) {
    const route = routing.routeByServiceId[service.id];
    yaml += `  ${service.id}:\n`;
    yaml += `    image: ${service.image}\n`;
    yaml += `    container_name: ${service.container_name}\n`;

    if (service.user) {
      yaml += `    user: "${replaceVars(String(service.user), vars)}"\n`;
    }

    if (service.capAdd?.length) {
      yaml += `    cap_add:\n`;
      service.capAdd.forEach(cap => { yaml += `      - ${cap}\n`; });
    }

    if (service.devices?.length) {
      yaml += `    devices:\n`;
      service.devices.forEach(dev => { yaml += `      - ${dev}\n`; });
    }

    if (service.env && Object.keys(service.env).length) {
      const envEntries = Object.entries(service.env).filter(
        ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
      );
      if (envEntries.length) {
        yaml += `    environment:\n`;
        for (const [key, val] of envEntries) {
          yaml += `      - ${key}=${replaceVars(String(val), vars)}\n`;
        }
      }
    }

    if (service.volumes?.length) {
      yaml += `    volumes:\n`;
      service.volumes.forEach(vol => {
        yaml += `      - ${replaceVars(vol, vars)}\n`;
      });
    }

    const activeDeps = (service.dependsOn || []).filter(
      depId => depId !== service.id && selectedIdsSet.has(depId)
    );

    if (route?.mode === "vpn") {
      yaml += `    network_mode: service:${route.gatewayId}\n`;
      yaml += `    depends_on:\n`;
      yaml += `      - ${route.gatewayId}\n`;
    } else {
      const ports = service.isVpnGateway ? routing.vpnPorts : (service.ports || []);
      if (ports.length) {
        yaml += `    ports:\n`;
        ports.forEach(port => { yaml += `      - "${port}"\n`; });
      }
      if (activeDeps.length) {
        yaml += `    depends_on:\n`;
        activeDeps.forEach(depId => { yaml += `      - ${depId}\n`; });
      }
      yaml += `    networks:\n`;
      yaml += `      - ${vars.networkName}\n`;
    }

    yaml += `    restart: ${service.restart || "unless-stopped"}\n\n`;
  }

  yaml += `networks:\n`;
  yaml += `  ${vars.networkName}:\n`;
  yaml += `    driver: bridge\n`;

  return yaml;
}

function generateMkdir(selectedServices, vars) {
  if (selectedServices.length === 0) return "# Selecione ao menos um serviço";
  const dirs = new Set();
  for (const service of selectedServices) {
    (service.hostDirs || []).forEach(d => dirs.add(replaceVars(d, vars)));
  }
  return dirs.size ? `mkdir -p ${Array.from(dirs).join(" \\\n  ")}` : "# Nenhuma pasta extra definida";
}

function renderAlerts(selectedServices, routing) {
  const alerts = [];

  const conflicts = detectPortConflicts(selectedServices, routing);
  for (const msg of conflicts) {
    alerts.push({ type: "warn", text: msg });
  }

  if (routing.vpnGateway && routing.vpnRoutedNames.length > 0) {
    alerts.push({
      type: "info",
      text: `VPN ativa: ${routing.vpnRoutedNames.join(", ")} roteado(s) via "${routing.vpnGateway.id}". No Sonarr/Radarr, aponte o host do cliente de download para "${routing.vpnGateway.id}" (em vez do nome do cliente).`
    });
  }

  els.alertsContainer.innerHTML = alerts
    .map(a => `<div class="alert ${a.type}">${a.text}</div>`)
    .join("");
}

function renderServicesList() {
  const byCategory = new Map();
  for (const service of SERVICES_CATALOG) {
    if (!byCategory.has(service.category)) byCategory.set(service.category, []);
    byCategory.get(service.category).push(service);
  }

  els.servicesContainer.innerHTML = "";
  for (const [category, services] of byCategory.entries()) {
    const group = document.createElement("div");
    group.className = "category-group";

    const title = document.createElement("p");
    title.className = "category-title";
    title.textContent = category;
    group.appendChild(title);

    for (const service of services) {
      const label = document.createElement("label");
      label.className = "service-item";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedIds.has(service.id);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selectedIds.add(service.id);
        else selectedIds.delete(service.id);
        updateOutput();
      });

      const info = document.createElement("div");
      const badge = service.vpnEligible ? `<span class="badge">suporta VPN</span>` : "";
      info.innerHTML = `<span class="service-name">${service.name}${badge}</span><span class="service-desc">${service.description}</span>`;

      label.appendChild(checkbox);
      label.appendChild(info);
      group.appendChild(label);
    }

    els.servicesContainer.appendChild(group);
  }
}

function updateOutput() {
  const vars = getVars();
  const selectedServices = SERVICES_CATALOG.filter(s => selectedIds.has(s.id));
  const routing = buildRoutingPlan(selectedServices);

  renderAlerts(selectedServices, routing);
  els.yamlOutput.textContent = generateCompose(selectedServices, vars, routing);
  els.mkdirOutput.textContent = generateMkdir(selectedServices, vars);

  if (els.nginxOutput) {
    const domainBase = els.domainBase ? els.domainBase.value : "arr.local";
    els.nginxOutput.textContent = generateNginxConf(selectedServices, routing, domainBase);
  }

  if (els.domainPreviewText) {
  const cleanDomain = normalizeDomainSuffix(els.domainBase?.value);
  els.domainPreviewText.textContent = `https://qb.${cleanDomain}`;
  }
}

async function copyText(text, btn) {
  const original = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "Copiado!";
  } catch {
    btn.textContent = "Erro ao copiar";
  }
  setTimeout(() => { btn.textContent = original; }, 1400);
}

function downloadYaml() {
  const blob = new Blob([els.yamlOutput.textContent], { type: "text/yaml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "docker-compose.yml";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

[els.puid, els.pgid, els.tz, els.networkName, els.configPath, els.dataPath].forEach(input => {
  input.addEventListener("input", updateOutput);
});

els.copyYamlBtn.addEventListener("click", () => copyText(els.yamlOutput.textContent, els.copyYamlBtn));
els.copyMkdirBtn.addEventListener("click", () => copyText(els.mkdirOutput.textContent, els.copyMkdirBtn));
els.downloadYamlBtn.addEventListener("click", downloadYaml);

if (els.copyNginxBtn && els.nginxOutput) {
  els.copyNginxBtn.addEventListener("click", () => copyText(els.nginxOutput.textContent, els.copyNginxBtn));
}

if (els.downloadNginxBtn && els.nginxOutput) {
  els.downloadNginxBtn.addEventListener("click", () =>
    downloadFile(els.nginxOutput.textContent, "stack.conf", "text/plain;charset=utf-8")
  );
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function normalizeDomainSuffix(rawValue) {
  const cleaned = String(rawValue || "arr.local")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/^\.+|\.+$/g, "")
    .replace(/[^a-z0-9.-]/g, "");

  return cleaned || "arr.local";
}

function syncDomainPresetWithInput() {
  if (!els.domainPreset || !els.domainBase) return;
  const current = normalizeDomainSuffix(els.domainBase.value);
  const optionValues = Array.from(els.domainPreset.options).map(o => o.value);
  els.domainPreset.value = optionValues.includes(current) ? current : "custom";
}

if (els.domainPreset && els.domainBase) {
  els.domainBase.addEventListener("blur", () => {
    els.domainBase.value = normalizeDomainSuffix(els.domainBase.value);
    syncDomainPresetWithInput();
    updateOutput();
  });
  els.domainPreset.addEventListener("change", () => {
    if (els.domainPreset.value === "custom") {
      els.domainBase.focus();
      els.domainBase.select();
    } else {
      els.domainBase.value = els.domainPreset.value;
      updateOutput();
    }
  });

  els.domainBase.addEventListener("input", () => {
    syncDomainPresetWithInput();
    updateOutput();
  });
}

function generateNginxConf(selectedServices, routing, domainBase = "arr.local") {
  const cleanDomain = normalizeDomainSuffix(domainBase);
  const proxied = selectedServices.filter(s => s.nginx && !s.isVpnGateway);

  if (!proxied.length) {
    return "# Nenhum serviço com configuração de proxy selecionado.";
  }

  let conf = `# Gerado automaticamente — salvar em ./nginx/conf.d/stack.conf\n\n`;

  for (const service of proxied) {
    const route = routing.routeByServiceId[service.id];
    const host = route?.mode === "vpn" ? route.gatewayId : (service.nginx.upstreamHost || service.id);
    const port = service.nginx.upstreamPort;
    const fqdn = `${service.nginx.subdomain}.${cleanDomain}`;

    conf += `server {\n`;
    conf += `    listen 80;\n`;
    conf += `    server_name ${fqdn};\n`;
    conf += `    return 301 https://$host$request_uri;\n`;
    conf += `}\n\n`;

    conf += `server {\n`;
    conf += `    listen 443 ssl;\n`;
    conf += `    server_name ${fqdn};\n\n`;
    conf += `    ssl_certificate     /etc/nginx/certs/cert.pem;\n`;
    conf += `    ssl_certificate_key /etc/nginx/certs/key.pem;\n\n`;
    conf += `    location / {\n`;
    conf += `        proxy_pass http://${host}:${port};\n`;
    conf += `        proxy_http_version 1.1;\n`;
    conf += `        proxy_set_header Host $host;\n`;
    conf += `        proxy_set_header X-Real-IP $remote_addr;\n`;
    conf += `        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n`;
    conf += `        proxy_set_header X-Forwarded-Proto $scheme;\n`;
    conf += `    }\n`;
    conf += `}\n\n`;
  }

  return conf;
}

renderServicesList();
syncDomainPresetWithInput();
updateOutput();

