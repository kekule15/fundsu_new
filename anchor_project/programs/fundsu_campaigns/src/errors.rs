use anchor_lang::prelude::*;

#[error_code]
pub enum CampaignError {
   #[msg("Title exceeds maximum length")]
    InvalidTitleLength,
    #[msg("Description exceeds maximum length")]
    InvalidDescriptionLength,
    #[msg("Target amount must be greater than zero")]
    InvalidTargetAmount,
    #[msg("Arithmetic overflow")]
    MathOverflow,
    #[msg("Maximum number of Likes Reached")]
    MaxLikesReached,
    #[msg("Maximum number of Dislikes Reached")]
    MaxDislikesReached,
    #[msg("Minimum number of Likes Reached")]
    MinLikesReached,
    #[msg("Minimum number of Dislikes Reached")]
    MinDislikesReached,
    #[msg("Comment too Long")]
    CommentTooLong,
    #[msg("Campaign is still locked")]
    CampaignLocked,
    #[msg("Campaign target not reached")]
    TargetNotReached,
    #[msg("Contribution amount must be greater than zero")]
    InvalidContribution,
    #[msg("Unauthorized withdrawal attempt")]
    UnauthorizedWithdrawal,
    #[msg("Invalid withdrawal amount")]
    InvalidWithdrawal,
    #[msg("Funds remaining in campaign")]
    FundsRemaining,
    #[msg("Unauthorized action")]
    Unauthorized,
}
