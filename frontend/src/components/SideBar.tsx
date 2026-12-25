"use client";

import { Megaphone, Plus, Rss, UserRound, Wallet, X } from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";
import { logoText } from "@/utils/media_files";
import { CircularImage } from "./CircularAvatar";
import "../styles/sidebar.css";
import { SidebarPages } from "@/utils/sidebar_utils";

const SIDEBAR_LINKS = [
  { label: SidebarPages.FEEDS, Icon: Rss },
  { label: SidebarPages.MY_CAMPAIGNS, Icon: Megaphone },
  { label: SidebarPages.WALLET, Icon: Wallet },
  { label: SidebarPages.PROFILE, Icon: UserRound },
] as const;

export function Sidebar() {
  const { activeItem, setActiveItem, isSidebarOpen, toggleSidebar } = useSidebar();

  const goTo = (label: string) => {
    setActiveItem(label);
    if (window.innerWidth < 1024 && isSidebarOpen) toggleSidebar();
  };

  return (
    <>
      {isSidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar} />}
      <aside className={`sidebar ${isSidebarOpen ? "sidebar-open" : ""}`} aria-label="Primary">
        <div className="sidebar-header">
          <button className="sidebar-logo" onClick={() => goTo(SidebarPages.FEEDS)} aria-label="FundsU home">
            <CircularImage src={logoText} alt="FundsU Logo" size={42} />
            <span>
              <span className="sidebar-logo-text">Funds<em>U</em></span>
              <span className="sidebar-tagline">Solana crowdfunding</span>
            </span>
          </button>
          <button className="sidebar-close" onClick={toggleSidebar} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-links">
          {SIDEBAR_LINKS.map(({ label, Icon }) => (
            <button
              key={label}
              className={`sidebar-link ${activeItem === label ? "active" : ""}`}
              onClick={() => goTo(label)}
              aria-current={activeItem === label ? "page" : undefined}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-cta">
          <button onClick={() => goTo(SidebarPages.MY_CAMPAIGNS)}>
            <Plus size={18} /> Start a campaign
          </button>
        </div>

        <div className="sidebar-footer">
          <span className="network-badge"><span className="network-dot" /> Solana Devnet</span>
          <p>Campaigns stay locked on-chain until their goal is reached.</p>
        </div>
      </aside>
    </>
  );
}
