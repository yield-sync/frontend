import { defineStore } from "pinia";


type State = {
	stock: {
		[key: string]: object
	}
}

type Getters = {
};

type Actions = {
}


export default defineStore<"Stock", State, Getters, Actions>(
	"Stock",
	{
		state: () =>
		{
			return {
				stock: {

				},
			};
		},

		getters: {
		},

		actions: {
			addStock(isin: string, stock: object)
			{
				this.stock[isin] = stock;
			}
		},
	}
);
