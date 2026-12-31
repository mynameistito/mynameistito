interface UsesItem {
  readonly name: string;
  readonly detail: string;
  readonly href: `https://${string}`;
}

interface UsesSection {
  readonly id: string;
  readonly title: string;
  readonly items: readonly UsesItem[];
}

/** The hardware, software and services featured on the uses page. */
export const usesSections: readonly UsesSection[] = [
  {
    id: "desktop",
    title: "Desktop PC",
    items: [
      {
        name: "AMD Ryzen 7 7700",
        detail: "8-core desktop processor",
        href: "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7700.html",
      },
      {
        name: "NVIDIA GeForce RTX 5060 Ti",
        detail: "16 GB graphics card",
        href: "https://www.nvidia.com/en-au/geforce/graphics-cards/50-series/rtx-5060-family/",
      },
      {
        name: "Gigabyte B850M FORCE WIFI6E",
        detail: "AM5 motherboard",
        href: "https://www.gigabyte.com/Motherboard/B850M-FORCE-WIFI6E",
      },
      {
        name: "Kingston FURY Beast DDR5",
        detail: "32 GB (2 × 16 GB), 5600 MT/s CL36 — KF556C36BBE-16",
        href: "https://www.kingston.com/datasheets/KF556C36BBE-16.pdf",
      },
      {
        name: "NZXT T120",
        detail: "CPU air cooler",
        href: "https://support.nzxt.com/hc/en-us/articles/55215225513883-What-CPU-sockets-is-the-T120-CPU-Cooler-compatible-with",
      },
      {
        name: "Kingston NV3 1 TB",
        detail: "NVMe SSD",
        href: "https://www.kingston.com/en/ssd/nv3-nvme-pcie-ssd",
      },
      {
        name: "Samsung 850 EVO 500 GB",
        detail: "SATA SSD",
        href: "https://www.samsung.com/sg/business/memory-storage/sata-ssd/850-evo-sata-3-2-5-inch-ssd-mz-75e500bw/",
      },
      {
        name: "Crucial MX500 250 GB",
        detail: "SATA SSD (product datasheet)",
        href: "https://content.crucial.com/content/dam/crucial/ssd-products/mx500/flyer/crucial-mx500-ssd-productflyer-letter-en.pdf#page=4",
      },
      {
        name: "Gigabyte C201",
        detail: "Case",
        href: "https://www.gigabyte.com/nz/PC-Case/GB-C201P",
      },
      {
        name: "DeepCool PL650D",
        detail: "650 W power supply",
        href: "https://www.deepcool.com/products/PowerSupplyUnits/powersupplyunits/2023/17601.shtml",
      },
      {
        name: "Windows 11 Pro",
        detail: "My desktop operating system",
        href: "https://www.microsoft.com/en-us/d/windows-11-pro/dg7gmgf0d8h4",
      },
    ],
  },
  {
    id: "desk",
    title: "Desk and peripherals",
    items: [
      {
        name: "Samsung 24-inch monitors",
        detail: "Three 1080p, 144 Hz displays (LS24HG31 series)",
        href: "https://www.samsung.com/nz/monitors/full-hd-1080p/essential-monitor-g3-g31h-24-inch-fhd-1080p-144hz-ls24hg310eexxy/",
      },
      {
        name: "Logitech G512 Carbon",
        detail: "Mechanical keyboard",
        href: "https://www.logitechg.com/en-us/shop/p/g512-mechanical-gaming-keyboard",
      },
      {
        name: "Logitech G604 LIGHTSPEED",
        detail: "Wireless mouse",
        href: "https://support.logi.com/hc/en-us/articles/360036029174-G604-LIGHTSPEED-Wireless-Gaming-Mouse",
      },
      {
        name: "Logitech G321 LIGHTSPEED",
        detail: "Wireless gaming headset",
        href: "https://www.logitechg.com/en-nz/shop/p/g321",
      },
      {
        name: "Behringer C-1U",
        detail: "USB condenser microphone",
        href: "https://behringer.com/en/products/0504-AAH",
      },
    ],
  },
  {
    id: "workflow",
    title: "Development environment",
    items: [
      { name: "Zed", detail: "Code editor", href: "https://zed.dev/" },
      {
        name: "Windows Terminal Preview",
        detail: "Terminal emulator",
        href: "https://github.com/microsoft/terminal",
      },
      {
        name: "PowerShell 7 (pwsh)",
        detail: "My shell on Windows",
        href: "https://github.com/PowerShell/PowerShell",
      },
      {
        name: "WSL",
        detail: "Linux environment on Windows",
        href: "https://learn.microsoft.com/windows/wsl/",
      },
      {
        name: "Kiri",
        detail: "Container workflow on Windows",
        href: "https://runkiri.com/",
      },
      { name: "Git", detail: "Version control", href: "https://git-scm.com/" },
      {
        name: "Worktrunk",
        detail: "Managing Git worktrees",
        href: "https://worktrunk.dev/",
      },
      {
        name: "GitHub",
        detail: "Repositories, pull requests and collaboration",
        href: "https://github.com/",
      },
    ],
  },
  {
    id: "ai",
    title: "AI coding",
    items: [
      {
        name: "T3 Code",
        detail: "My main interface for managing coding agents",
        href: "https://t3.codes/",
      },
      {
        name: "OpenAI",
        detail: "GPT models and Codex",
        href: "https://openai.com/codex/",
      },
      {
        name: "Google AI",
        detail: "Gemini models",
        href: "https://gemini.google.com/",
      },
      {
        name: "Grok",
        detail: "xAI models",
        href: "https://grok.com/",
      },
    ],
  },
  {
    id: "stack",
    title: "Development stack",
    items: [
      {
        name: "TypeScript",
        detail: "My main language for web and tooling",
        href: "https://www.typescriptlang.org/",
      },
      {
        name: "Effect",
        detail: "Typed application logic and services",
        href: "https://effect.website/",
      },
      {
        name: "Bun",
        detail: "Runtime, package manager and scripts",
        href: "https://bun.sh/",
      },
      {
        name: "Node.js",
        detail: "JavaScript runtime and compatibility",
        href: "https://nodejs.org/",
      },
      {
        name: "TanStack Start",
        detail: "Full-stack React applications",
        href: "https://tanstack.com/start",
      },
      { name: "React", detail: "User interfaces", href: "https://react.dev/" },
      {
        name: "Tailwind CSS",
        detail: "Styling",
        href: "https://tailwindcss.com/",
      },
      {
        name: "Vite",
        detail: "Frontend development and builds",
        href: "https://vite.dev/",
      },
      {
        name: "Turborepo",
        detail: "Monorepo task orchestration",
        href: "https://turborepo.dev/",
      },
      {
        name: "Ultracite",
        detail: "Linting and formatting with Oxlint and Oxfmt",
        href: "https://www.ultracite.ai/",
      },
      {
        name: "npm",
        detail: "Publishing packages",
        href: "https://www.npmjs.com/",
      },
      { name: "Vitest", detail: "Tests", href: "https://vitest.dev/" },
      {
        name: "Knip",
        detail: "Finding unused code and dependencies",
        href: "https://knip.dev/",
      },
      {
        name: "Lefthook",
        detail: "Git hooks",
        href: "https://github.com/evilmartians/lefthook",
      },
      {
        name: "Changesets",
        detail: "Package versioning and releases",
        href: "https://github.com/changesets/changesets",
      },
    ],
  },
  {
    id: "infrastructure",
    title: "Infrastructure and operations",
    items: [
      {
        name: "Cloudflare",
        detail: "Workers, Durable Objects, R2, D1, KV, DNS, and Zero Trust",
        href: "https://www.cloudflare.com/",
      },
      {
        name: "Alchemy",
        detail: "Infrastructure as code and deployments",
        href: "https://alchemy.run/",
      },
      {
        name: "Tailscale",
        detail: "Private networking and SSH",
        href: "https://tailscale.com/",
      },
      {
        name: "GitHub Actions",
        detail: "Continuous integration and deployment",
        href: "https://github.com/features/actions",
      },
      {
        name: "CodeRabbit",
        detail: "Automated pull request reviews",
        href: "https://www.coderabbit.ai/",
      },
      {
        name: "Codecov",
        detail: "Test coverage reporting",
        href: "https://about.codecov.io/",
      },
      {
        name: "Socket",
        detail: "Package supply-chain security",
        href: "https://socket.dev/",
      },
      {
        name: "ssh.gift",
        detail: "Disposable Linux environments for remote builds and tests",
        href: "https://ssh.gift/",
      },
      {
        name: "1Password",
        detail: "Passwords, SSH keys and Git commit signing",
        href: "https://1password.com/",
      },
    ],
  },
  {
    id: "everyday",
    title: "Everyday apps and devices",
    items: [
      {
        name: "Helium",
        detail: "Web browser",
        href: "https://helium.computer/",
      },
      {
        name: "Google Workspace",
        detail: "Email and collaboration",
        href: "https://workspace.google.com/",
      },
      {
        name: "Discord",
        detail: "Community and team communication",
        href: "https://discord.com/",
      },
      {
        name: "Signal",
        detail: "Private messaging",
        href: "https://signal.org/",
      },
      {
        name: "Linear",
        detail: "Project and issue tracking",
        href: "https://linear.app/",
      },
      {
        name: "Steam",
        detail: "Gaming",
        href: "https://store.steampowered.com/",
      },
      {
        name: "Samsung Galaxy S21 Ultra",
        detail: "Android phone",
        href: "https://www.samsung.com/nz/business/smartphones/galaxy-s/galaxy-s21-ultra-5g-g988-sm-g998bzngxnz/",
      },
      {
        name: "YubiKey",
        detail: "Hardware authentication",
        href: "https://www.yubico.com/products/",
      },
    ],
  },
];
