import {readFileSync} from 'node:fs'
import {parseStudy} from '../src/price/market.ts'

// Spring compares this exact test fixture with a live HTTP response.
const contract = new URL('../../backend/src/test/resources/price-study.json', import.meta.url)
export const study = parseStudy(JSON.parse(readFileSync(contract, 'utf8')))
