/**
* Chart.js defaults for the "chart room" theme. Imported once in main.ts.
*/
import { Chart } from "chart.js";


export const chartColors = {
	grid: "#1E2E4D",
	tick: "#8D9BBA",
	foam: "#E6ECF8",
	lavender: "#A27BFF",
	lavenderDim: "rgba(162, 123, 255, 0.28)",
	sonar: "#4FE3E0",
	up: "#36E3A1",
	down: "#FF5C8A",
	tooltip: "#13223D",
};

Chart.defaults.color = chartColors.tick;
Chart.defaults.borderColor = chartColors.grid;
Chart.defaults.font.family = "'IBM Plex Sans', system-ui, sans-serif";
Chart.defaults.font.size = 12;

// Plugin defaults may not exist until the plugins are registered; set() creates the paths
Chart.defaults.set("plugins.tooltip", {
	backgroundColor: chartColors.tooltip,
	borderColor: chartColors.grid,
	borderWidth: 1,
	titleColor: chartColors.foam,
	bodyColor: chartColors.foam,
	cornerRadius: 0,
	padding: 10,
});

Chart.defaults.set("plugins.legend.labels", {
	boxWidth: 12,
	boxHeight: 8,
});
