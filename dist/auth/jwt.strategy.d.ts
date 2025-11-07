import { Strategy } from 'passport-jwt';
type JwtPayload = {
    sub: number;
    username: string;
    role: 'ADMIN_FISCAL' | 'AGENT_FISCAL' | 'ENTREPRISE';
};
declare const JwtStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtStrategy extends JwtStrategy_base {
    constructor();
    validate(payload: JwtPayload): Promise<{
        id: number;
        username: string;
        role: "ADMIN_FISCAL" | "AGENT_FISCAL" | "ENTREPRISE";
    }>;
}
export {};
