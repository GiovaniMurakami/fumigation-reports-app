import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { IconButton } from "../ui";

/**
 * Light/dark theme switch (icon button with tooltip).
 * @param {{ className?: string, tooltipSide?: "top"|"right"|"bottom"|"left" }} props
 */
export function ThemeToggle({ className, tooltipSide = "bottom" }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  return (
    <IconButton
      label={dark ? "Ativar modo claro" : "Ativar modo escuro"}
      tooltipSide={tooltipSide}
      onClick={() => toggleTheme()}
      className={className}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </IconButton>
  );
}
