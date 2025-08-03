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
	stockCandle1h: {
		[key: string]: object
	},
	stockCandle1d: {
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
				stockCandle1h: {

				},
				stockCandle1d: {

				},
			};
		},

		actions: {
			addStockCandle(
				selectedCandleInterval: "1m" | "3m" | "5m" | "15m" | "1h" | "1d",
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
					case '1h':
						this.stockCandle1h[cik] = stockCandle1m;
						break;
					case '1d':
						this.stockCandle1d[cik] = stockCandle1m;
						break;
					default:
						break;
				}
			}
		},
	}
);
