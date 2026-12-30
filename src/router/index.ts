import { createRouter, createWebHistory } from "vue-router";

import CryptocurrencyView from "@/views/CryptocurrencyView.vue";
import HomeView from "@/views/HomeView.vue";
import LoginView from "@/views/LoginView.vue";
import PortfolioView from "@/views/PortfolioView.vue";
import RegisterView from "@/views/RegisterView.vue";
import SearchCryptocurrencyView from "@/views/SearchCryptocurrencyView.vue";
import StockView from "@/views/StockView.vue";
import WatchlistsView from "@/views/WatchlistsView.vue";
import WatchlistView from "@/views/WatchlistView.vue";


export default createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	routes: [
		{
			path: "/",
			name: "home",
			component: HomeView
		},
		{
			path: "/cryptocurrency/:symbol",
			name: "cryptocurrency",
			component: CryptocurrencyView,
		},
		{
			path: "/login",
			name: "login",
			component: LoginView
		},
		{
			path: "/register",
			name: "register",
			component: RegisterView
		},
		{
			path: "/portfolio/:id",
			name: "portfolio",
			component: PortfolioView
		},
		{
			path: "/watchlist",
			name: "watchlists",
			component: WatchlistsView,
		},
		{
			path: "/watchlist/:id",
			name: "watchlist",
			component: WatchlistView,
		},
		{
			path: "/stock/:cik",
			name: "stock",
			component: StockView,
		},
		{
			path: "/search-cryptocurrency/:query",
			name: "search-cryptocurrency",
			component: SearchCryptocurrencyView,
		},
	]
});
