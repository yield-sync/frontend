import { defineStore } from "pinia";


type State = {
	stockCandle1m: {
		[key: string]: object
	}
}


export default defineStore<"StockCandle1m", State, {}, {}>(
	"StockCandle1m",
	{
		state: () =>
		{
			return {
				stockCandle1m: {

				},
			};
		},

		actions: {
			addStockCandle1m(cik: string, stockCandle1m: object)
			{
				this.stockCandle1m[cik] = stockCandle1m;
			}
		},
	}
);
