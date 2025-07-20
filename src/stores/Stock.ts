import { defineStore } from "pinia";


type State = {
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
		},
	}
);
