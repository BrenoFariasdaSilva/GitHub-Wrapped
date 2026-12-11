import { bounds, summarize, validLogin, validYear } from '../shared/stats.mjs';
export class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
const PROFILE = `query Profile($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){login name avatarUrl url bio contributionsCollection(from:$from,to:$to){totalCommitContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
const REPOS = `query Repos($login:String!,$after:String){user(login:$login){repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}){pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`;
