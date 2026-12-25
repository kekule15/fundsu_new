use anchor_lang::prelude::*;
use anchor_lang::system_program::{self, Transfer};
use crate::errors::CampaignError;
use crate::states::*;


pub fn contribute(
    ctx: Context<Contribute>,
    amount: u64,
) -> Result<()> {
    // 1) Fast guards (clear, cheap errors)
    require!(amount > 0, CampaignError::InvalidContribution);
    // require!(title.as_bytes().len() <= TITLE_LENGTH, CampaignError::InvalidTitleLength);

    // require_keys_eq!(ctx.accounts.campaign.author, author, CampaignError::Unauthorized);

    // 3) Log a small breadcrumb trail (helps quickly debug test failures)
    msg!("Instruction: Contribute");
    msg!("  Campaign: {}", ctx.accounts.campaign.key());
    //msg!("  Author:   {}", author);
    msg!("  From     : {}", ctx.accounts.contributor.key());
    msg!("  Amount   : {}", amount);

  
    let cpi_accounts = Transfer {
        from: ctx.accounts.contributor.to_account_info(),
        to:   ctx.accounts.campaign.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(ctx.accounts.system_program.to_account_info(), cpi_accounts);
    system_program::transfer(cpi_ctx, amount)?; // ← fails cleanly if payer lacks funds, etc.

    // 5) Update state safely. Do this *after* the transfer so we never
    //    record a contribution that didn't happen on-chain.
    let campaign = &mut ctx.accounts.campaign;
    campaign.current_amount = campaign
        .current_amount
        .checked_add(amount)
        .ok_or(CampaignError::MathOverflow)?;

    if campaign.current_amount >= campaign.target_amount {
        campaign.locked = false;
    }

    // 6) Emit event (optional but recommended)
    emit!(crate::events::CampaignContributed {
        campaign: campaign.key(),
        contributor: ctx.accounts.contributor.key(),
        amount,
        new_total: campaign.current_amount,
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}
#[derive(Accounts)]
pub struct Contribute<'info> {
    #[account(mut)]
    pub contributor: Signer<'info>,

    #[account(
        mut,
        seeds = [
            campaign.title.as_bytes(),
            CAMPAIGN_SEED.as_bytes(),
            campaign.author.as_ref(),  // Use the passed author Pubkey in seeds
        ],
        bump = campaign.bump,
    )]
    pub campaign: Account<'info, Campaign>,

    pub system_program: Program<'info, System>,
}
