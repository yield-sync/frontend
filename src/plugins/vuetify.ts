import "vuetify/styles";

import * as components from "vuetify/components";
import * as directives from "vuetify/directives";

import { aliases, mdi } from "vuetify/iconsets/mdi";
import { createVuetify } from "vuetify";


/**
* Yield Sync "chart room" palette: sea-navy hull, lavender signal (from the harpoon logo), sonar cyan for live data.
* Keep in sync with src/styles/variables.scss.
*/
export const colors = {
	primary: "#A27BFF",
	secondary: "#4FE3E0",

	background: "#08101F",
	surface: "#0E1A30",
	"surface-variant": "#13223D",
	"on-surface-variant": "#E6ECF8",

	danger: "#FF5C8A",

	error: "#FF5C8A",
	info: "#4FE3E0",
	success: "#36E3A1",
	warning: "#FFB547",

	// Legacy names still used in a few templates
	light: "#E6ECF8",
	dark: "#08101F",
	"dark-light": "#0E1A30",

	bull: "#36E3A1",
	bear: "#FF5C8A",
};


export default createVuetify({
	components,

	directives,

	theme: {
		defaultTheme: "chartRoom",
		themes: {
			chartRoom: {
				dark: true,
				colors,
				variables: {
					"border-color": "#1E2E4D",
					"border-opacity": 1,
					"high-emphasis-opacity": 1,
					"medium-emphasis-opacity": 0.72,
					"disabled-opacity": 0.4,
				},
			},
		},
	},

	defaults: {
		VTextField: {
			variant: "outlined",
			density: "comfortable",
			color: "primary",
			rounded: 0,
		},
		VSelect: {
			variant: "outlined",
			density: "comfortable",
			color: "primary",
			rounded: 0,
		},
		VBtn: {
			rounded: 0,
			elevation: 0,
		},
		VCard: {
			elevation: 0,
			rounded: 0,
		},
		VMenu: {
			contentClass: "hud-menu",
		},
	},

	icons: {
		defaultSet: "mdi",
		aliases,
		sets: {
			mdi
		}
	}
});
