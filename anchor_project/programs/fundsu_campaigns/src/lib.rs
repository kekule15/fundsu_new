#![allow(unexpected_cfgs)]

use crate::instructions::*;
use anchor_lang::prelude::*;

declare_id!("9ZtgtUtzDRraorcWZM7vSE7ydGhCJfhpMcV9hbTgLsRr");


pub mod errors;
pub mod instructions;
pub mod states;
mod events;
#[program]
pub mod fundsu_campaigns {
    use super::*;
   

    // Campaign creation
    pub fn initialize_campaign(
        ctx: Context<InitializeCampaign>,
        title: String,
        description: String,
        target_amount: u64,
    ) -> Result<()> {
        instructions::initialize_campaign::initialize_campaign(ctx, title, description, target_amount)
    }

    // Contribution handling
    pub fn contribute(
        ctx: Context<Contribute>,
        amount: u64,
        
    ) -> Result<()> {
        instructions::contribute::contribute(ctx, amount)
    }

    // Withdraw funds (close account )
    pub fn withdraw_all(
        ctx: Context<WithdrawAll>,
    ) -> Result<()> {
        instructions::withdraw::withdraw_all_and_close(ctx)
    }


 
}
