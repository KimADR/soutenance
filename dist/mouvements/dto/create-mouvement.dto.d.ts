export declare enum MouvementTypeDto {
    CREDIT = "CREDIT",
    DEBIT = "DEBIT"
}
export declare class CreateMouvementDto {
    entrepriseId: number;
    type: MouvementTypeDto;
    amount: number;
    description?: string;
}
