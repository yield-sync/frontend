import "vuetify/styles";

import * as components from "vuetify/components";
import * as directives from "vuetify/directives";

import { aliases, mdi } from "vuetify/iconsets/mdi";
import { createVuetify } from "vuetify";


// This changes the colors of the components
export const colors = {
	primary: "rgb(255, 255, 255)",
	secondary: "rgba(62, 51, 82, 1)",

	background: "rgb(245, 245, 250)",
	surface: "rgb(255, 255, 255)",

	danger: "rgb(255, 82, 82)",

	error: "rgb(200, 40, 40)",
	info: "rgb(33, 150, 243)",
	success: "rgb(11, 175, 16)",
	warning: "rgb(251, 140, 0)",

	light: "rgb(255, 255, 255)",
	dark: "rgb(6, 4, 39)",
	"dark-light": "rgb(18, 16, 49)",

	bull: "#30cc5a",
	bear: "#f63538",
};


export default createVuetify({
	components,

	directives,

	theme: {
		defaultTheme: "myCustomTheme",
		themes: {
			myCustomTheme: {
				dark: false,
				colors
			},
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
