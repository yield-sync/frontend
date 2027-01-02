/**
* Two decimals from $1 up; four significant digits below, so coins worth fractions of a cent don't show as $0.00
*/
export function formatPrice(value: number): string
{
	if (Math.abs(value) >= 1 || value === 0)
	{
		return `$${value.toFixed(2)}`;
	}

	return `$${value.toLocaleString("en-US", { maximumSignificantDigits: 4, maximumFractionDigits: 20 })}`;
}
