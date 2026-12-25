use anchor_lang::prelude::*;
use crate::errors::CampaignError;
use crate::states::*;
use crate::events::CampaignInitialized;

pub fn initialize_campaign(
    ctx: Context<InitializeCampaign>,
    title: String,
    description: String,
    target_amount: u64,
) -> Result<()> {
    // Validate title length (max 32 bytes for PDA seed)
    require!(title.as_bytes().len() <= TITLE_LENGTH, CampaignError::InvalidTitleLength);
    require!(
        description.len() <= DESCRIPTION_LENGTH,
        CampaignError::InvalidDescriptionLength
    );
    require!(target_amount > 0, CampaignError::InvalidTargetAmount);

    let campaign_account = &mut ctx.accounts.campaign;

    campaign_account.author = ctx.accounts.authority.key();
    campaign_account.title = title.clone();
    campaign_account.description = description.clone();
    campaign_account.target_amount = target_amount;
    campaign_account.current_amount = 0;
    campaign_account.locked = true;
    campaign_account.likes = 0;
    campaign_account.dislikes = 0;
    campaign_account.bump = ctx.bumps.campaign;

    emit!(CampaignInitialized {
        campaign: ctx.accounts.campaign.key(),
        author: ctx.accounts.authority.key(),
        title,
        description,
        target_amount,
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}

#[derive(Accounts)]
#[instruction(title: String)]
pub struct InitializeCampaign<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + Campaign::INIT_SPACE,
        seeds = [
            title.as_bytes(),
            CAMPAIGN_SEED.as_bytes(),
            authority.key().as_ref(),
        ],
        bump
    )]
    pub campaign: Account<'info, Campaign>,
    pub system_program: Program<'info, System>,
}