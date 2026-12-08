import { defineStore } from "pinia";

import {
	API_BASE_URL,
	clearToken,
	getSectors,
	getStatus,
	getToken,
	listPortfolios,
	onUnauthorized,
} from "@/api";
import type { Portfolio } from "@/api";


type State = {
	baseAPIURL: string,
	loggedIn: boolean,
	portfolios: Portfolio[],
	sectors: string[],
	/** null until the server status has loaded (or when it could not be loaded) */
	userCreationEnabled: boolean | null,
}

type Getters = {
};

type Actions = {
	setLoggedIn(state: boolean): void,
	logout(): void,
	setSectors(): Promise<void>,
	loadStatus(): Promise<void>,
	getPortfolios(): Promise<void>
	init(): void,
}


export default defineStore<"App", State, Getters, Actions>(
	"App",
	{
		state: () =>
		{
			return {
				baseAPIURL: API_BASE_URL,

				loggedIn: !!getToken(),
				portfolios: [
				],
				sectors: [
				],
				userCreationEnabled: null,
			};
		},

		getters: {
		},

		actions: {
			setLoggedIn(state: boolean)
			{
				this.loggedIn = state;
			},

			logout()
			{
				clearToken();

				this.loggedIn = false;
				this.portfolios = [
				];
			},

			async setSectors(): Promise<void>
			{
				const sectors: string[] = await getSectors();

				if (!Array.isArray(sectors) || sectors.length === 0)
				{
					throw new Error("No sectors found");
				}

				this.sectors = sectors;
			},

			async loadStatus(): Promise<void>
			{
				const status = await getStatus();

				this.userCreationEnabled = status.user_creation_enabled === true;
			},

			async getPortfolios(): Promise<void>
			{
				this.portfolios = await listPortfolios();
			},

			async init()
			{
				// A request with an expired or invalid token logs the user out
				onUnauthorized(() =>
				{
					this.logout();
				});

				const [sectors, status] = await Promise.allSettled([this.setSectors(), this.loadStatus()]);

				if (sectors.status === "rejected")
				{
					console.error("[app-store] Failed to initialize sectors:", sectors.reason);
				}

				if (status.status === "rejected")
				{
					console.error("[app-store] Failed to load server status:", status.reason);
				}
			},
		},
	}
);
