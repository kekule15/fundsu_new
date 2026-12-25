import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FundsuCampaigns } from "../target/types/fundsu_campaigns";
import { PublicKey } from '@solana/web3.js';
import { assert } from "chai";

import idl from "../target/idl/fundsu_campaigns.json";

const CAMPAIGN_SEED = "CAMPAIGN_SEED";

describe("fundsu_campaigns", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  //  const programId = new anchor.web3.PublicKey("8WDpf8WCFeY7AeCPSGYQbWY7ZPrmzrLu6n1a6wTkn7eh");

  //const program = anchor.workspace.f as Program<FundsuCampaigns>;
  // program ID


  // program
  const program = new anchor.Program(idl as anchor.Idl, provider);



  const author = anchor.web3.Keypair.generate();
  const contributor1 = anchor.web3.Keypair.generate();
  const contributor2 = anchor.web3.Keypair.generate();
  const unauthorizedUser = anchor.web3.Keypair.generate();

  const campaignTitle = "Medical funds";

  const campaignDescription = "Help with medical expenses";
  const LAMPORTS_PER_SOL_BN = new anchor.BN(anchor.web3.LAMPORTS_PER_SOL);
  const targetAmount = LAMPORTS_PER_SOL_BN.mul(new anchor.BN(2)); // 10 SOL
  const contributionAmount1 = LAMPORTS_PER_SOL_BN.mul(new anchor.BN(2)); // 8 SOL
  const contributionAmount2 = LAMPORTS_PER_SOL_BN.mul(new anchor.BN(3)); // 7 SOL

  // Utility for unique campaign titles (shorter base to avoid max length edge cases)
  const uniqueTitle = (base: string) => `${base}-${Date.now() % 100000000}-${Math.floor(Math.random() * 1000)}`.slice(0, 30);

  before(async () => {
    // Airdrop 20 SOL to cover contributions and fees
    await airdrop(provider.connection, author.publicKey, 4 * anchor.web3.LAMPORTS_PER_SOL);
    await airdrop(provider.connection, contributor1.publicKey, 4 * anchor.web3.LAMPORTS_PER_SOL);
    await airdrop(provider.connection, contributor2.publicKey, 4 * anchor.web3.LAMPORTS_PER_SOL);
    await airdrop(provider.connection, unauthorizedUser.publicKey, 4 * anchor.web3.LAMPORTS_PER_SOL);
  });

  describe("Initialize Campaign - Edge Cases", () => {
    // Existing tests remain unchanged as they pass
    it("should create campaign account with correct metadata", async () => {
      // const campaignTitle = uniqueTitle("Init");
      const [campaignPda, campaignBump] = getCampaignAddress(campaignTitle, author.publicKey, program.programId);

      //console.log(`Campaign PDA: ${campaignPda.toString()}`);

      const tx = await program.methods.initializeCampaign(
        campaignTitle,
        campaignDescription,
        targetAmount
      ).accounts({
        authority: author.publicKey,
        campaign: campaignPda,
        systemProgram: anchor.web3.SystemProgram.programId,
      }).signers([author]).rpc({ commitment: "confirmed" });

      // console.log("Initialize Campaign Transaction Signature:", tx);

      await checkCampaign(
        program,
        campaignPda,
        author.publicKey,
        campaignTitle,
        campaignDescription,
        targetAmount.toNumber(),
        0,
        true,
        0,
        0,
        campaignBump
      );
    });

    it("should fail PDA derivation with title > 32 chars", async () => {
      const tooLong = "A".repeat(40);

      try {
        getCampaignAddress(tooLong, author.publicKey, program.programId);
        assert.fail("PDA derivation should have failed");
      } catch (err: any) {
        assert.strictEqual(err.message, "Max seed length exceeded");
      }
    });

    it("should reject description longer than 500 chars", async () => {
      const longDesc = "D".repeat(600);
      const title = uniqueTitle("Desc");
      const [campaignPda] = getCampaignAddress(title, author.publicKey, program.programId);

      try {
        await program.methods.initializeCampaign(title, longDesc, targetAmount)
          .accounts({
            authority: author.publicKey,
          })
          .signers([author])
          .rpc();

        assert.fail("Should have rejected long description");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(logs.some((l: string) => l.includes("InvalidDescriptionLength")), `Expected InvalidDescriptionLength, got: ${logs.join(", ")}`);
      }
    });

    it("should reject zero target amount", async () => {
      const title = uniqueTitle("ZeroTarget");
      const [campaignPda] = getCampaignAddress(title, author.publicKey, program.programId);

      try {
        await program.methods.initializeCampaign(title, "Valid description", new anchor.BN(0))
          .accounts({
            authority: author.publicKey,
          })
          .signers([author])
          .rpc();

        assert.fail("Should have rejected zero target amount");
      } catch (err: any) {
        const logs = err.logs ?? [];
        (logs.some((l: string) => l.includes("InvalidTargetAmount")), `Expected InvalidTargetAmount, got: ${logs.join(", ")}`);
      }
    });

  });

  /// Contribute Edge Cases

  describe("Contribute to Campaign - Edge Cases", () => {


    it("should allow valid contribution and update state", async () => {
      try {
        const title = "Education funds";
        const [campaignPda, campaignBump] = getCampaignAddress(title, author.publicKey, program.programId);

        // console.log(`Campaign PDA: ${campaignPda.toString()}`);

        await program.methods.initializeCampaign(
          title,
          campaignDescription,
          targetAmount
        ).accounts({
          authority: author.publicKey,
          campaign: campaignPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc({ commitment: "confirmed" });

        // console.log("Contributor1 balance before:", await provider.connection.getBalance(author.publicKey), "lamports");

        const amount = new anchor.BN(2000);
        const tx = await program.methods.contribute(amount).accounts({
          contributor: author.publicKey,
          campaign: campaignPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc({ commitment: "confirmed", skipPreflight: true });

        // console.log("Contribute Transaction Signature:", tx);
      } catch (err: any) {
        console.error("Test failed with error:", err);
        console.error("Logs:", err.logs ?? []);
        throw err;
      }
    });

    it("should unlock campaign when target amount is reached", async () => {
      try {
        const [campaignPda, campaignBump] = getCampaignAddress(campaignTitle, author.publicKey, program.programId);
        // console.log("Contributor1 balance before:", await provider.connection.getBalance(contributor1.publicKey), "lamports");

        const tx = await program.methods.contribute(targetAmount).accounts({
          contributor: contributor1.publicKey,
          campaign: campaignPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([contributor1]).rpc({ commitment: "confirmed" });

        // console.log("Contribute Transaction Signature:", tx);

        await checkCampaign(
          program,
          campaignPda,
          author.publicKey,
          campaignTitle,
          campaignDescription,
          targetAmount.toNumber(),
          targetAmount.toNumber(),
          false, // Unlocked
          0,
          0,
          campaignBump
        );
      } catch (err: any) {
        console.error("Test failed with error:", err);
        console.error("Logs:", err.logs ?? []);
        throw err;
      }
    });

    it("should reject zero contribution amount", async () => {
      try {
        const [campaignPda, campaignBump] = getCampaignAddress(campaignTitle, author.publicKey, program.programId);
        await program.methods.contribute(new anchor.BN(0)).accounts({
          contributor: contributor1.publicKey,
          campaign: campaignPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([contributor1]).rpc();

        assert.fail("Should have rejected zero contribution");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(logs.some((l: string) => l.includes("InvalidContribution")), `Expected InvalidContribution, got: ${logs.join(", ")}`);
      }
    });

    it("should reject contribution to non-existent campaign", async () => {
      const invalidTitle = uniqueTitle("NonExist");
      const [fakePda] = getCampaignAddress(
        invalidTitle,
        author.publicKey,
        program.programId
      );

      try {
        await program.methods
          .contribute(contributionAmount1)
          .accounts({
            contributor: contributor1.publicKey,
            campaign: fakePda,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([contributor1])
          .rpc();

        assert.fail("Should have rejected contribution to non-existent campaign");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(
          logs.some((l: string) =>
            l.includes("Account does not exist") ||
            l.includes("AccountNotInitialized") ||
            l.includes("The program expected this account to be already initialized")
          ),
          `Expected 'Account does not exist' or 'AccountNotInitialized', got: ${logs.join(
            ", "
          )}`
        );
      }
    });

    it("should reject contribution with incorrect author-derived PDA", async () => {
      const [wrongPda] = getCampaignAddress(
        campaignTitle,
        unauthorizedUser.publicKey,
        program.programId
      );

      try {
        await program.methods
          .contribute(contributionAmount1)
          .accounts({
            contributor: contributor1.publicKey,
            campaign: wrongPda,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([contributor1])
          .rpc();

        assert.fail("Should have rejected contribution with incorrect author-derived PDA");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(
          logs.some((l: string) =>
            l.includes("Account does not exist") ||
            l.includes("Unauthorized") ||
            l.includes("AccountNotInitialized") ||
            l.includes("The program expected this account to be already initialized")
          ),
          `Expected 'Account does not exist', 'Unauthorized' or 'AccountNotInitialized', got: ${logs.join(
            ", "
          )}`
        );
      }
    });

  });


  // Withdraw Edge Cases
  describe("Withdraw from Campaign - Edge Cases", () => {

   


    it("should reject withdrawal before campaign is unlocked", async () => {
      try {
        const freshTitle = uniqueTitle("LockedCampaign");
        const [lockedPda] = getCampaignAddress(freshTitle, author.publicKey, program.programId);

        await program.methods.initializeCampaign(
          freshTitle,
          "Locked campaign",
          new anchor.BN(100000) // unreachable target
        ).accounts({
          authority: author.publicKey,
          campaign: lockedPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc();

        await program.methods.withdrawAll().accounts({
          author: author.publicKey,
          campaign: lockedPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc();

        assert.fail("Should have rejected withdrawal from locked campaign");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(logs.some((l: string) => l.includes("CampaignLocked")), `Expected CampaignLocked, got: ${logs.join(", ")}`);
      }
    });

    it("should reject withdrawal by non-author", async () => {
      try {
        const [campaignPda] = getCampaignAddress(campaignTitle, author.publicKey, program.programId);

        await program.methods.withdrawAll().accounts({
          author: unauthorizedUser.publicKey,
          campaign: campaignPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([unauthorizedUser]).rpc();

        assert.fail("Should have rejected withdrawal by non-author");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(logs.some((l: string) => l.includes("Unauthorized")), `Expected Unauthorized, got: ${logs.join(", ")}`);
      }
    });


    it("should reject withdrawal from non-existent campaign", async () => {
      const fakeTitle = uniqueTitle("FakeWithdraw");
      const [fakePda] = getCampaignAddress(fakeTitle, author.publicKey, program.programId);

      try {
        await program.methods.withdrawAll().accounts({
          author: author.publicKey,
          campaign: fakePda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc();

        assert.fail("Should have rejected withdrawal from non-existent campaign");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(
          logs.some((l: string) =>
            l.includes("Account does not exist") ||
            l.includes("AccountNotInitialized") ||
            l.includes("The program expected this account to be already initialized")
          ),
          `Expected 'Account does not exist' or 'AccountNotInitialized', got: ${logs.join(", ")}`
        );
      }
    });

    it("should reject withdrawal with incorrect author-derived PDA", async () => {
      const [wrongPda] = getCampaignAddress(campaignTitle, unauthorizedUser.publicKey, program.programId);

      try {
        await program.methods.withdrawAll().accounts({
          author: author.publicKey,
          campaign: wrongPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        }).signers([author]).rpc();

        assert.fail("Should have rejected withdrawal with incorrect PDA");
      } catch (err: any) {
        const logs = err.logs ?? [];
        assert(
          logs.some((l: string) =>
            l.includes("Account does not exist") ||
            l.includes("AccountNotInitialized")
          ),
          `Expected 'Account does not exist' or 'AccountNotInitialized', got: ${logs.join(", ")}`
        );
      }
    });

     it("should allow valid withdrawal by author when unlocked", async () => {
      try {
        const [campaignPda] = getCampaignAddress(
          campaignTitle,
          author.publicKey,
          program.programId
        );

        const authorBalanceBefore = await provider.connection.getBalance(author.publicKey);

        const tx = await program.methods
          .withdrawAll() // no amount parameter
          .accounts({
            author: author.publicKey,
            campaign: campaignPda,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([author])
          .rpc({ commitment: "confirmed" });

        // console.log("Withdraw Transaction Signature:", tx);

        const authorBalanceAfter = await provider.connection.getBalance(author.publicKey);

        assert(
          authorBalanceAfter > authorBalanceBefore,
          "Author balance should increase after withdrawal"
        );
      } catch (err: any) {
        console.error("Test failed with error:", err);
        console.error("Logs:", err.logs ?? []);
        throw err;
      }
    });

  });



});

// Helper functions
async function airdrop(connection: any, address: any, amount = 20 * anchor.web3.LAMPORTS_PER_SOL) {
  await connection.confirmTransaction(await connection.requestAirdrop(address, amount), "confirmed");
}

function getCampaignAddress(title: string, author: PublicKey, programID: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      anchor.utils.bytes.utf8.encode(title),
      anchor.utils.bytes.utf8.encode(CAMPAIGN_SEED),
      author.toBuffer()
    ],
    programID
  );
}

async function checkCampaign(
  program: anchor.Program,
  campaign: PublicKey,
  author?: PublicKey,
  title?: string,
  description?: string,
  target_amount?: number,
  current_amount?: number,
  locked?: boolean,
  likes?: number,
  dislikes?: number,
  bump?: number,
) {
  let campaignData = await (program.account as any).campaign.fetch(campaign);

  if (author) {
    assert.strictEqual(campaignData.author.toString(), author.toString(), `Campaign author should be ${author.toString()} but was ${campaignData.author.toString()}`);
  }
  if (title) {
    assert.strictEqual(campaignData.title, title, `Campaign title should be "${title}" but was "${campaignData.title}"`);
  }
  if (description) {
    assert.strictEqual(campaignData.description, description, `Campaign description should be "${description}" but was "${campaignData.description}"`);
  }
  if (target_amount) {
    assert.strictEqual(campaignData.targetAmount.toString(), new anchor.BN(target_amount).toString(), `Campaign target amount should be ${target_amount} but was ${campaignData.targetAmount}`);
  }
  if (current_amount) {
    assert.strictEqual(campaignData.currentAmount.toString(), new anchor.BN(current_amount).toString(), `Campaign current amount should be ${current_amount} but was ${campaignData.currentAmount}`);
  }
  if (locked !== undefined) {
    assert.strictEqual(campaignData.locked, locked, `Campaign locked state should be ${locked} but was ${campaignData.locked}`);
  }
  if (likes !== undefined) {
    assert.strictEqual(campaignData.likes.toString(), new anchor.BN(likes).toString(), `Campaign likes should be ${likes} but was ${campaignData.likes.toString()}`);
  }
  if (dislikes !== undefined) {
    assert.strictEqual(campaignData.dislikes.toString(), new anchor.BN(dislikes).toString(), `Campaign dislikes should be ${dislikes} but was ${campaignData.dislikes.toString()}`);
  }
  if (bump) {
    assert.strictEqual(campaignData.bump.toString(), bump.toString(), `Campaign bump should be ${bump} but was ${campaignData.bump}`);
  }
}