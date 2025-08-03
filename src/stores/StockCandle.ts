import { defineStore } from "pinia";


type State = {
	stockCandle1m: {
		[key: string]: object
	},
	stockCandle3m: {
		[key: string]: object
	},
	stockCandle5m: {
		[key: string]: object
	},
	stockCandle15m: {
		[key: string]: object
	},
	stockCandle60m: {
		[key: string]: object
	},
	stockCandle1440m: {
		[key: string]: object
	}
}


export default defineStore<"StockCandle", State, {}, {}>(
	"StockCandle",
	{
		state: () =>
		{
			return {
				stockCandle1m: {

				},
				stockCandle3m: {

				},
				stockCandle5m: {

				},
				stockCandle15m: {

				},
				stockCandle60m: {

				},
				stockCandle1440m: {

				},
			};
		},

		actions: {
			addStockCandle(
				selectedCandleInterval: "1m" | "3m" | "5m" | "15m" | "60m" | "1440m",
				cik: string,
				stockCandle1m: object
			)
			{
				switch (selectedCandleInterval)
				{
					case '1m':
						this.stockCandle1m[cik] = stockCandle1m;
						break;
					case '3m':
						this.stockCandle3m[cik] = stockCandle1m;
						break;
					case '5m':
						this.stockCandle5m[cik] = stockCandle1m;
						break;
					case '15m':
						this.stockCandle15m[cik] = stockCandle1m;
						break;
					case '60m':
						this.stockCandle60m[cik] = stockCandle1m;
						break;
					case '1440m':
						this.stockCandle1440m[cik] = stockCandle1m;
						break;
					default:
						break;
				}
			}
		},
	}
);
