import { defineStore } from "pinia";

import {
	API_BASE_URL,
	clearToken,
	getSectors,
	getToken,
	listPortfolios,
	onUnauthorized,
} from "@/api";
import type { Portfolio } from "@/api";


type State = {
	baseAPIURL: string,
	loggedIn: boolean,
	portfolios: Portfolio[],
	sectors: string[]
}

type Getters = {
};

type Actions = {
	setLoggedIn(state: boolean): void,
	logout(): void,
	setSectors(): Promise<void>,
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

				try
				{
					await this.setSectors();
				}
				catch (e)
				{
					console.error("[app-store] Failed to initialize sectors:", e);
				}
			},
		},
	}
);
