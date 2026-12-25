use anchor_lang::prelude::*;

pub const TITLE_LENGTH: usize = 32;
pub const DESCRIPTION_LENGTH: usize = 500;
pub const COMMENT_LENGTH: usize = 500;
pub const CAMPAIGN_SEED: &str = "CAMPAIGN_SEED";
pub const REACTION_SEED: &str = "TWEET_REACTION_SEED";
pub const COMMENT_SEED: &str = "COMMENT_SEED";

#[derive(AnchorDeserialize, AnchorSerialize, Clone, InitSpace)]
pub enum ReactionType {
    Like,
    Dislike,
}

#[account]
#[derive(InitSpace)]
pub struct Campaign {
    pub author: Pubkey,
    #[max_len(TITLE_LENGTH)]
    pub title: String,
    #[max_len(DESCRIPTION_LENGTH)]
    pub description: String,

    // fundraising
    pub target_amount: u64,   // in lamports
    pub current_amount: u64,  // tracked; (also equals donations on the PDA minus rent)
    pub locked: bool,         // true until current_amount >= target_amount // whether funds can be withdrawn

    // social
    pub likes: u64,
    pub dislikes: u64,

    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Reaction {
    pub reaction_author: Pubkey,
    pub parent_campaign: Pubkey,
    pub reaction: ReactionType,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Comment {
    pub comment_author: Pubkey,
    pub parent_campaign: Pubkey,
    #[max_len(COMMENT_LENGTH)]
    pub content: String,
    pub bump: u8,
}
