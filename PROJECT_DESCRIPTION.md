# Project Description

**Deployed Frontend URL:** https://fundsu.vercel.app

**Solana Program ID:** 9ZtgtUtzDRraorcWZM7vSE7ydGhCJfhpMcV9hbTgLsRr

## Project Overview

### Description
FundsU is a Solana-based decentralized fundraising platform that enables transparent campaign creation, contribution, and withdrawal. It combines on-chain guarantees with off-chain enhancements by synchronizing real-time campaign data to Firebase Firestore.
Users can freely browse all campaigns without connecting their wallet, but wallet connection (e.g., Phantom or Solflare) is required to contribute or create campaigns. Campaigns remain locked until their fundraising goal is reached. Once unlocked, the campaign author can withdraw the funds, at which point the campaign account is closed and rent fees are returned to the author.
This hybrid architecture ensures a balance between cost efficiency (storing large/optional data off-chain) and trustless integrity (managing funds and critical state on-chain).

### Key Features
- **Campaign Creation**: Users can create campaigns with titles, descriptions, targets, and metadata.
- **Contribution**: Anyone with a connected wallet can contribute SOL until the target is met.
- **Locked Campaigns**: Campaigns are locked until they meet their target amount.
- **Author Withdrawals**: Only campaign authors can withdraw, automatically closing the campaign and refunding rent.
- **Real-Time Sync**: On-chain program accounts sync seamlessly with Firestore for live updates.
- **Off-Chain Enhancements**: Images, categories, tags, updates, and contributors count are stored off-chain for a richer UI without increasing on-chain costs.
- **User Profiles**: Each connected wallet gets a unique UID in Firestore, enabling customizable profiles with names, avatars, and transparency features.
  
### How to Use the dApp
1. **Connect Wallet**: Generate a new 12-word seed phrase or import existing one to create your wallet.
2. **Manage Profile**: Update your personal information and profile image in the profile section
3. **Fund Wallet**: Copy your wallet address from your profile and airdrop test SOL from the Solana faucet (Devnet).
4. **Explore Campaigns**: Browse active campaigns on the feed without connecting your wallet.
5. **Create Campaign**: After connecting, head to "My Campaigns" and set up a new campaign.
6. **Contribute to Campaigns**: Select a campaign, enter an amount, and contribute SOL directly to the PDA.
7. **Track Progress**: Monitor campaign metrics like contributions and progress toward target.
8. **Withdraw**: Campaign authors can withdraw funds once targets are met (campaign unlocks automatically)
9. **Automatic Sync**: All updates are reflected in real-time, both on-chain and in Firestore.


## Program Architecture
The FundsU dApp uses a hybrid architecture with core functionality on Solana blockchain and supplementary data in Firebase Firestore. The Solana program manages campaign creation, contributions, and withdrawals using Program Derived Addresses for secure account management.

### PDA Usage
The program uses deterministic Program Derived Addresses to create unique campaign accounts for each user-campaign combination.

**PDAs Used:**
1. Campaign PDA: Derived from seeds [campaign_title, "CAMPAIGN_SEED", author_pubkey] - ensures each campaign has a unique address based on title and author

### Program Instructions

**Instructions Implemented:**
- **InitializeCampaign**: Creates a new campaign PDA with metadata (author, title, description, target amount, locked = true).
- **Contribute**: Allows contributors to transfer SOL to the campaign PDA. Updates current_amount and unlocks campaign when the target is met.
- **WithdrawAll**: Allows the author to withdraw all funds when unlocked. Closes the campaign PDA and refunds rent to the author.

### Account Structure

```rust
#[account]
#[derive(InitSpace)]
pub struct Campaign {
    pub author: Pubkey,          // Campaign creator (author)
    #[max_len(TITLE_LENGTH)]
    pub title: String,           // Campaign title
    #[max_len(DESCRIPTION_LENGTH)]
    pub description: String,     // Campaign description

    // fundraising
    pub target_amount: u64,      // Target in lamports
    pub current_amount: u64,     // Current contributions
    pub locked: bool,            // True until target is met

    // social
    pub likes: u64,              // 
    pub dislikes: u64,           //

    pub bump: u8,                // PDA bump
}

```

## Testing

### Test Coverage
Comprehensive test suite covering all instructions with both successful operations and error conditions to ensure program security and reliability.

**Happy Path Tests:**
- **Initialize Campaign**:  Successfully creates campaign account with correct metadata
- **Contribute to Campaign**: Properly processes contributions and updates campaign state
- **Unlock campaign**: Automatically unlocks campaign when target is reached.
- **Withdraw from Campaign**: Author withdraws successfully, closing account and receiving rent + funds.

**Unhappy Path Tests:**
1. **Initialize Campaign Edge Cases**:
 - Fails with title exceeding 32 characters
 - Fails with description exceeding 500 characters
 - Rejects zero target amount
2. **Contribute Edge Cases**:
 - Rejects zero contribution amount
 - Rejects contribution to non-existent campaign
 - Rejects contribution with incorrect PDA derivation
3. **Withdraw Edge Cases**:
 - Rejects withdrawal before campaign is unlocked
 - Rejects withdrawal by non-author users
 - Rejects withdrawal from non-existent campaign
 - Rejects withdrawal with incorrect PDA derivation

### Running Tests
```bash
# Commands to run your tests
anchor test
```

### Additional Notes for Evaluators

This project represents a complete full-stack dApp solution on Solana with several innovative features:

- **Custom Wallet Implementation**: Transitioned from external wallet adapters to a self-contained wallet system using BIP39 seed phrases for improved mobile compatibility and user experience.
- **Mobile-First Approach**: The custom wallet system addresses the significant challenge of wallet connectivity on mobile devices, where traditional wallet extensions often fail or provide poor user experiences.
- **Self-Signing Transaction Mechanism**: Implemented a complete transaction signing system that allows users to sign transactions directly with their generated key pairs, eliminating external wallet dependencies.
- **Hybrid Architecture**: The combination of on-chain Solana program for core functionality and off-chain Firebase for extended metadata demonstrates a practical approach to minimizing transaction costs while maintaining rich features.
- **Real-time Synchronization**: Implemented a sync system that automatically detects and reconciles differences between on-chain program accounts and off-chain Firebase storage, ensuring data consistency.
- **Transaction Tracking**: Developed transaction parsing that detects both contributions (transfers to campaign PDA) and withdrawals (transfers from campaign PDA) with proper validation.
- **User Experience Focus**: The platform allows browsing without authentication while maintaining security for interactions, creating a balance between accessibility and functionality.
- **Production-Ready Structure**: The codebase includes proper error handling, input validation, and edge case management throughout both the Solana program and frontend application.

### Reason for Wallet System Transition:
The decision to implement a custom wallet system using 12-word seed phrases was driven by the significant usability challenges with traditional wallet connectors on mobile devices. Mobile browsers often lack support for wallet extensions, creating barriers for users. Our solution provides:

- Universal accessibility across all devices and browsers
- Consistent user experience without extension dependencies
- Simplified onboarding process for non-technical users
- Enhanced mobile compatibility with touch-optimized interfaces
- Complete control over the authentication and transaction signing flow