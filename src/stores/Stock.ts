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
			addStock(cik: string, stock: object)
			{
				this.stock[cik] = stock;
			}
		},
	}
);
