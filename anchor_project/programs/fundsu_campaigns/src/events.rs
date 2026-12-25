// events.rs
use anchor_lang::prelude::*;

#[event]
pub struct CampaignInitialized {
    pub campaign: Pubkey,
    pub author: Pubkey,
    pub title: String,
    pub description: String,
    pub target_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct CampaignContributed {
    pub campaign: Pubkey,
    pub contributor: Pubkey,
    pub amount: u64,
    pub new_total: u64,
    pub timestamp: i64,
}

#[event]
pub struct CampaignWithdrawn {
    pub campaign: Pubkey,
    pub author: Pubkey,
    pub recipient: Pubkey,
    pub amount_withdrawn: u64,
    pub timestamp: i64,
}

#[event]
pub struct CampaignClosed {
    pub campaign: Pubkey,
    pub author: Pubkey,
    pub amount_withdrawn: u64,
    pub timestamp: i64,
}

// #[event]
// pub struct CampaignLockStatusChanged {
//     pub campaign: Pubkey,
//     pub locked: bool,
//     pub timestamp: i64,
// }

// // Optional events for social features (if you're keeping likes/comments)
// #[event]
// pub struct CampaignLiked {
//     pub campaign: Pubkey,
//     pub user: Pubkey,
//     pub timestamp: i64,
// }

// #[event]
// pub struct CampaignDisliked {
//     pub campaign: Pubkey,
//     pub user: Pubkey,
//     pub timestamp: i64,
// }

// #[event]
// pub struct CommentAdded {
//     pub campaign: Pubkey,
//     pub commenter: Pubkey,
//     pub comment: String,
//     pub timestamp: i64,
// }