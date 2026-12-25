use crate::errors::CampaignError;
use crate::events::{CampaignClosed, CampaignWithdrawn};
use crate::states::*;
use anchor_lang::prelude::*;

/// Withdraw ALL funds from campaign and CLOSE the account completely
/// Only the campaign author can initiate and receive funds
pub fn withdraw_all_and_close(ctx: Context<WithdrawAll>) -> Result<()> {
    let campaign_key = ctx.accounts.campaign.key();
    let author_key = ctx.accounts.campaign.author;
    //let bump = ctx.accounts.campaign.bump;

    // Validate campaign state
    require!(!ctx.accounts.campaign.locked, CampaignError::CampaignLocked);
    require!(
        ctx.accounts.author.key() == author_key,
        CampaignError::Unauthorized
    );
    require!(
        ctx.accounts.campaign.current_amount >= ctx.accounts.campaign.target_amount,
        CampaignError::TargetNotReached
    );

    // Get total lamports (including rent)
    let total_lamports = ctx.accounts.campaign.to_account_info().lamports();
    require!(total_lamports > 0, CampaignError::InvalidWithdrawal);

    // Emit events before account is closed
    emit!(CampaignWithdrawn {
        campaign: campaign_key,
        author: author_key,
        recipient: author_key, // now always author
        amount_withdrawn: total_lamports,
        timestamp: Clock::get()?.unix_timestamp,
    });

    emit!(CampaignClosed {
        campaign: campaign_key,
        author: author_key,
        amount_withdrawn: total_lamports,
        timestamp: Clock::get()?.unix_timestamp,
    });

    //Account automatically closes here (Anchor transfers funds + rent to author)
    Ok(())
}

#[derive(Accounts)]
pub struct WithdrawAll<'info> {
    /// Must be the campaign author
    #[account(mut)]
    pub author: Signer<'info>,

    #[account(
        mut,
        close = author,  // rent + funds go back to author
        seeds = [
            campaign.title.as_bytes(),
            CAMPAIGN_SEED.as_bytes(),
            campaign.author.as_ref(),
        ],
        bump = campaign.bump,
        has_one = author @ CampaignError::Unauthorized
    )]
    pub campaign: Account<'info, Campaign>,

    pub system_program: Program<'info, System>,
}
