// Para adicionar um novo serviço, basta incluir um novo objeto neste array.
//
// const 
SERVICES_CATALOG = [
  {
    id: "prowlarr",
    name: "Prowlarr",
    category: "Automação (*arr)",
    description: "Gerenciador de indexadores e trackers.",
    defaultSelected: true,
    image: "lscr.io/linuxserver/prowlarr:latest",
    container_name: "prowlarr",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: ["{{CONFIG_PATH}}/prowlarr:/config"],
    ports: ["9696:9696"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/prowlarr"],
    nginx: { subdomain: "prowlarr", upstreamPort: 9696 },
  },
  {
    id: "jackett",
    name: "Jackett",
    description: "Gerenciador de indexadores e trackers (alternativa ao Prowlarr)",
    category: "Automação (*arr)",
    image: "lscr.io/linuxserver/jackett:latest",
    containerName: "jackett",
    ports: ["9117:9117"],
    volumes: [
      "./config/jackett:/config",
      "/data/torrents:/downloads"
    ],
    environment: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}",
      AUTO_UPDATE: "true"
    },
    restart: "unless-stopped",
    nginx: {
      subdomain: "jackett",
      upstreamHost: "jackett",
      upstreamPort: 9117
    }
  },
  {
    id: "sonarr",
    name: "Sonarr",
    category: "Automação (*arr)",
    description: "Automação e organização de séries.",
    defaultSelected: true,
    image: "lscr.io/linuxserver/sonarr:latest",
    container_name: "sonarr",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: [
      "{{CONFIG_PATH}}/sonarr:/config",
      "{{DATA_PATH}}:/data"
    ],
    ports: ["8989:8989"],
    restart: "unless-stopped",
    hostDirs: [
      "{{CONFIG_PATH}}/sonarr",
      "{{DATA_PATH}}/media/tv"
    ],
    nginx: { subdomain: "sonarr", upstreamPort: 8989 },
  },
  {
    id: "radarr",
    name: "Radarr",
    category: "Automação (*arr)",
    description: "Automação e organização de filmes.",
    defaultSelected: true,
    image: "lscr.io/linuxserver/radarr:latest",
    container_name: "radarr",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: [
      "{{CONFIG_PATH}}/radarr:/config",
      "{{DATA_PATH}}:/data"
    ],
    ports: ["7878:7878"],
    restart: "unless-stopped",
    hostDirs: [
      "{{CONFIG_PATH}}/radarr",
      "{{DATA_PATH}}/media/movies"
    ],
    nginx: { subdomain: "radarr", upstreamPort: 7878 }
  },
  {
    id: "bazarr",
    name: "Bazarr",
    category: "Automação (*arr)",
    description: "Download automático de legendas.",
    defaultSelected: false,
    image: "lscr.io/linuxserver/bazarr:latest",
    container_name: "bazarr",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: [
      "{{CONFIG_PATH}}/bazarr:/config",
      "{{DATA_PATH}}/media:/data/media"
    ],
    ports: ["6767:6767"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/bazarr"],
    nginx: { subdomain: "bazarr", upstreamPort: "6767" }
  },
  {
    id: "qbittorrent",
    name: "qBittorrent",
    category: "Download",
    description: "Cliente torrent leve com WebUI.",
    defaultSelected: true,
    vpnEligible: true,
    vpnPorts: ["8080:8080"],
    image: "lscr.io/linuxserver/qbittorrent:latest",
    container_name: "qbittorrent",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}",
      WEBUI_PORT: "8080"
    },
    volumes: [
      "{{CONFIG_PATH}}/qbittorrent:/config",
      "{{DATA_PATH}}/torrents:/data/torrents"
    ],
    ports: ["8080:8080", "6881:6881", "6881:6881/udp"],
    restart: "unless-stopped",
    hostDirs: [
      "{{CONFIG_PATH}}/qbittorrent",
      "{{DATA_PATH}}/torrents"
    ],
    nginx: { subdomain: "qb", upstreamPort: 8080 },
  },
  {
    id: "qui",
    name: "qui",
    category: "Automações",
    description: "Cross-seed solution for qBittorrent",
    defaultSelected: true,
    image: "ghcr.io/autobrr/qui:latest",
    container_name: "qui",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}",
      UMASK: "002"
    },
    volumes: [
      "./qui:/config"
    ],
    restart: "unless-stopped",
    ports: ["7476:7476"],
    hostDirs: ["./qui"],
    nginx: { subdomain: "qui", upstreamPort: 7476 },
  },
  {
    id: "autobrr",
    name: "autobrr",
    category: "Automações",
    description: "modern download automation tool for torrents.",
    defaultSelected: true,
    image: "ghcr.io/autobrr/autobrr:latest",
    container_name: "autobrr",
    user: "{{PUID}}:{{PGID}}",
    env: {
      TZ: "{{TZ}}"
    },
    volumes: ["{{CONFIG_PATH}}/autobrr:/config"],
    ports: ["7474:7474"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/autobrr"],
    nginx: { subdomain: "autobrr", upstreamPort: 7474 },
  },
  {
    id: "jellyfin",
    name: "Jellyfin",
    category: "Media Server",
    description: "Servidor de mídia gratuito e open-source.",
    defaultSelected: false,
    image: "lscr.io/linuxserver/jellyfin:latest",
    container_name: "jellyfin",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: [
      "{{CONFIG_PATH}}/jellyfin:/config",
      "{{DATA_PATH}}/media:/data/media"
    ],
    ports: ["8096:8096"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/jellyfin"],
    nginx: { subdomain: "jellyfin", upstreamPort: 8096 },
  },
  {
    id: "gluetun",
    name: "Gluetun",
    category: "Rede / VPN",
    description: "Túnel VPN em contêiner para rotear clientes compatíveis.",
    defaultSelected: false,
    isVpnGateway: true,
    image: "qmcgaw/gluetun:latest",
    container_name: "gluetun",
    capAdd: ["NET_ADMIN"],
    devices: ["/dev/net/tun:/dev/net/tun"],
    env: {
      TZ: "{{TZ}}",
      VPN_SERVICE_PROVIDER: "custom",
      VPN_TYPE: "wireguard"
    },
    volumes: ["{{CONFIG_PATH}}/gluetun:/gluetun"],
    ports: [],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/gluetun"]
  },
  {
    id: "emby",
    name: "Emby",
    category: "Media Server",
    description: "Servidor de mídia com suporte a apps nativos e hardware transcoding.",
    defaultSelected: false,
    image: "lscr.io/linuxserver/emby:latest",
    container_name: "emby",
    env: {
      PUID: "{{PUID}}",
      PGID: "{{PGID}}",
      TZ: "{{TZ}}"
    },
    volumes: [
      "{{CONFIG_PATH}}/emby:/config",
      "{{DATA_PATH}}/media:/data/media"
    ],
    ports: ["8097:8096"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/emby"],
    nginx: { subdomain: "emby", upstreamPort: 8097 },
  },

  // No objeto do nginx:
  {
    id: "nginx",
    name: "Nginx (Proxy Reverso)",
    category: "Rede / Proxy",
    description: "Proxy reverso com HTTPS local para acessar os serviços por domínio.",
    defaultSelected: false,
    image: "nginx:alpine",
    container_name: "nginx",
    volumes: [
      "./nginx/conf.d:/etc/nginx/conf.d:ro",
      "./nginx/certs:/etc/nginx/certs:ro"
    ],
    ports: ["80:80", "443:443"],
    dependsOn: ["prowlarr", "sonarr", "radarr", "bazarr", "qbittorrent", "qui", "autobrr", "jellyfin", "emby", "gluetun", "seerr"],
    restart: "unless-stopped",
    hostDirs: ["./nginx/conf.d", "./nginx/certs"]
  },
  {
    id: "seerr",
    name: "Seerr",
    description: "Gerenciamento de solicitações de filmes e séries.",
    category: "Media Server",
    image: "ghcr.io/seerr-team/seerr:latest",
    containerName: "seerr",
    init: true,
    ports: ["5055:5055"],
    volumes: ["{{CONFIG_PATH}}/seerr:/app/config"],
    environment: {
      LOG_LEVEL: "debug",
      TZ: "{{TZ}}"
    },
    healthcheck: {
      test: "wget --no-verbose --tries=1 --spider http://localhost:5055/api/v1/settings/public || exit 1",
      start_period: "20s",
      timeout: "3s",
      interval: "15s",
      retries: 3
    },
    securityOpt: ["no-new-privileges"],
    capDrop: ["ALL"],
    restart: "unless-stopped",
    hostDirs: ["{{CONFIG_PATH}}/seerr"],
    nginx: { subdomain: "seerr", upstreamPort: 5055 },

  }
];

