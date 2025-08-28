import React from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import insta from "../assets/instalogoo.png";
import homeIcon from "../assets/home.png";
import searchIcon from "../assets/search.png";
import explore from "../assets/social.png";
import reels from "../assets/reels.png";
import chat from "../assets/chat.png";
import heart from "../assets/heart.png";
import add from "../assets/add.png";
import user from "../assets/user.png";
import MoreMenu from "../pages/MoreMenu";
import next from "../pages/Next";

export default function Sidebar() {
  const navigate = useNavigate();

  const Item = (to: string, label: string, icon?: string | React.ReactNode) => {
    if (to === "/moremenu") {
      return (
        <MoreMenu
          key={to}
          label={label === "MoreMenu" ? "More" : label}
          className="sideBtn"
          onSettings={() => navigate("/settings")}
          onSwitchAccounts={() => console.log("Switch accounts")}
          onLogout={() => navigate("/logout")}
        />
      );
    }
    return (
      <NavLink
        key={to}
        to={to}
        end
        className={({ isActive }) => `sideBtn ${isActive ? "active" : ""}`}
      >
        <span className="sideBtnRow">
          {icon &&
            (typeof icon === "string" ? (
              <img src={icon} alt="" className="sideIcon" aria-hidden="true" />
            ) : (
              icon
            ))}
          <span>{label}</span>
        </span>
      </NavLink>
    );
  };

  return (
    <aside className="sidebar">
      <Link to="/home" className="brand">
        <img src={insta} alt="insta" className="logo-text" />
      </Link>
      {Item("/home", "Home", homeIcon)}
      {Item("/search", "Search", searchIcon)}
      {Item("/explore", "Explore", explore)}
      {Item("/reels", "Reels", reels)}
      {Item("/messages", "Messages", chat)}
      {Item("/notifications", "Notifications", heart)}
      {Item("/create", "Create", add)}
      {Item("/profile", "Profile", user)}
      {Item("/moremenu", "MoreMenu")}
    </aside>
  );
}
