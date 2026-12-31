import Phaser from 'phaser';
import { FORM_ORDER, FORMS } from '../config/forms';
import { createDefaultModifiers } from '../config/oracles';
import { SoundSynth } from '../systems/SoundSynth';
import type { FormConfig, FormId, OracleModifiers } from '../types/game';

export interface AttackHitboxEvent {
  x: number;
  y: number;
  width: number;
  height: number;
  damage: number;
  armorPiercing: boolean;
  knockbackX: number;
  isDogBite: boolean;
  isSpecial?: boolean;
  stunMs?: number;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  public formId: FormId = 'human';
  public hp = 100;
  public maxHp = 100;
  public shield = 0;
  public soul = 40;
  public maxSoul = 100;
  public godMode = false;
  public oracleMods: OracleModifiers = createDefaultModifiers();

  public isCrouching = false;
  public isTransforming = false;
  public isSlowed = false;
  public dropThroughUntil = 0;
  public hasCeilingAbove?: (x: number, bottomY: number, targetHeight: number) => boolean;
  public invulnUntil = 0;
  public dashUntil = 0;
  public dashCooldownUntil = 0;
  public attackCooldownUntil = 0;
  public specialCooldownUntil = 0;
  public hurtUntil = 0;
  public facing: 1 | -1 = 1;

  private comboStep = 0;
  private comboResetAt = 0;
  private lastAfterimageAt = 0;
  private attackAnimUntil = 0;
  private specialAnimUntil = 0;
  private readonly humanScale = 0.5;

  // Input keys
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyJ!: Phaser.Input.Keyboard.Key;
  private keyK!: Phaser.Input.Keyboard.Key;
  private keyL!: Phaser.Input.Keyboard.Key;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;
  private keyC!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private key1!: Phaser.Input.Keyboard.Key;
  private key2!: Phaser.Input.Keyboard.Key;
  private key3!: Phaser.Input.Keyboard.Key;
  private key4!: Phaser.Input.Keyboard.Key;
  private keyQ!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;

  public onAttack?: (evt: AttackHitboxEvent) => void;
  public onTransform?: (newForm: FormId, oldForm: FormId) => void;
  public onTransformStart?: () => void;
  public onTransformEnd?: () => void;
  public onKuaiKuaiTrigger?: (x: number, y: number) => void;
  public onSwapShockwave?: (x: number, y: number, damage: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'creeper_human', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setDepth(10);
    this.registerAnimations();
    this.applyFormBody('human');
    this.bindKeys();
  }

  private registerAnimations(): void {
    const anims = this.scene.anims;
    const ensure = (key: string, tex: string, frames: number[], frameRate: number, repeat = -1) => {
      if (anims.exists(key)) return;
      anims.create({
        key,
        frames: frames.map((frame) => ({ key: tex, frame })),
        frameRate,
        repeat,
      });
    };

    const range = (start: number, count: number) => Array.from({ length: count }, (_, i) => start + i);
    ensure('human_idle', 'creeper_human', range(0, 6), 7);
    ensure('human_run', 'creeper_human', range(6, 6), 11);
    ensure('human_jump', 'creeper_human', range(12, 6), 10, 0);
    ensure('human_attack', 'creeper_human', range(18, 6), 18, 0);
    ensure('human_hurt', 'creeper_human', range(24, 6), 14, 0);
    ensure('human_ult', 'creeper_human', range(30, 6), 14, 0);
    ensure('human_transform', 'creeper_human', range(36, 6), 14, 0);
    ensure('human_transform_intro', 'creeper_human', range(36, 4), 8, 0);
    ensure('human_transform_outro', 'creeper_human', [39, 38, 37, 36], 8, 0);

    for (const id of ['ox', 'horse', 'dog'] as const) {
      const tex = `form_${id}`;
      ensure(`${id}_idle`, tex, [0, 1], 4);
      ensure(`${id}_run`, tex, [2, 3, 4, 5], id === 'horse' ? 11 : 8);
      ensure(`${id}_jump`, tex, [2, 4], 5);
      ensure(`${id}_attack`, tex, [6, 7], 11, 0);
    }
  }

  get form(): FormConfig {
    return FORMS[this.formId];
  }

  private bindKeys(): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;
    this.cursors = kb.createCursorKeys();
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyL = kb.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyX = kb.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.keyC = kb.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.key1 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
    this.key2 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    this.key3 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE);
    this.key4 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR);
    this.keyQ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
  }

  private applyFormBody(id: FormId): void {
    const cfg = FORMS[id];
    const body = this.body as Phaser.Physics.Arcade.Body;
    const prevBottom = body.bottom || this.y + 56;
    if (id === 'human') {
      this.setTexture('creeper_human', 0);
      this.setScale(this.humanScale);
      const texW = cfg.width / this.humanScale;
      const texH = cfg.height / this.humanScale;
      body.setSize(texW, texH);
      body.setOffset((this.width - texW) / 2, this.height - texH - 12);
    } else {
      this.setTexture(`form_${id}`, 0);
      this.setScale(1);
      body.setSize(cfg.width, cfg.height);
      body.setOffset((this.width - cfg.width) / 2, this.height - cfg.height);
    }
    if (prevBottom > 0) {
      this.y = prevBottom - this.displayHeight / 2;
    }
    this.play(`${id}_idle`, true);
  }

  public switchForm(target: FormId): boolean {
    if (this.isTransforming || target === this.formId) return false;
    if (this.formId !== 'human' && target !== 'human') {
      this.showFloatingText('需先變回人形!', '#fbbf24');
      return false;
    }
    if (target !== 'human' && this.formId === 'human' && this.soul < 15) {
      this.showFloatingText('獸魂不足!', '#ef4444');
      return false;
    }
    if (target !== 'human' && this.soul <= 1) {
      this.showFloatingText('沒能量了!', '#ef4444');
      return false;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const targetCfg = FORMS[target];
    if (
      targetCfg.height > this.form.height &&
      this.hasCeilingAbove?.(this.x, body.bottom, targetCfg.height)
    ) {
      this.showFloatingText('頭頂有風管! 先鑽出去', '#fbbf24');
      return false;
    }

    const oldForm = this.formId;
    const prevBottom = body.bottom || this.y + 56;
    this.isTransforming = true;
    this.isCrouching = false;

    // Show Creeper engineer transform first 4 frames (forward into beast, reversed back to human)
    const isDetransform = target === 'human';
    const animKey = isDetransform ? 'human_transform_outro' : 'human_transform_intro';
    this.setTexture('creeper_human', isDetransform ? 39 : 36);
    this.setScale(this.humanScale);
    if (prevBottom > 0) {
      this.y = prevBottom - this.displayHeight / 2;
    }
    SoundSynth.transform();
    this.play(animKey, true);

    let finished = false;
    const finishTransform = () => {
      if (finished) return;
      finished = true;
      this.isTransforming = false;
      this.formId = target;
      this.applyFormBody(target);

      // Transform burst
      this.scene.cameras.main.shake(90, 0.004);
      this.setTintFill(0xffffff);
      this.scene.time.delayedCall(90, () => this.clearTint());

      if (this.oracleMods.swapShockwaveDamage > 0) {
        this.onSwapShockwave?.(this.x, this.y, this.oracleMods.swapShockwaveDamage);
      }

      this.showFloatingText(FORMS[target].name, '#60a5fa');
      this.onTransformEnd?.();
      this.onTransform?.(target, oldForm);
    };

    this.onTransformStart?.();
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + animKey, finishTransform);
    this.scene.time.delayedCall(560, finishTransform);
    return true;
  }

  public addSoul(amount: number): void {
    if (this.soul >= this.maxSoul && this.oracleMods.overtimeShieldOnMaxSoul) {
      this.shield = Math.min(50, this.shield + 25);
      this.showFloatingText('加班護盾 +25', '#eab308');
      return;
    }
    this.soul = Math.min(this.maxSoul, this.soul + amount);
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public takeDamage(amount: number, sourceX: number): boolean {
    if (this.godMode) return false;
    const now = this.scene.time.now;
    if (now < this.invulnUntil) return false;

    // Ox form has 35% damage reduction (armor/server rack)
    const dmg = this.formId === 'ox' ? Math.max(1, Math.round(amount * 0.65)) : amount;
    let remaining = dmg;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    this.hp = Math.max(0, this.hp - remaining);
    this.invulnUntil = now + 750;
    this.hurtUntil = now + 180;
    SoundSynth.hurt();

    // Horizontal knockback only unless Ox (no upward hop)
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.formId !== 'ox') {
      const dir = this.x >= sourceX ? 1 : -1;
      body.setVelocityX(dir * 220);
    }

    this.setTint(0xef4444);
    this.scene.time.delayedCall(140, () => this.clearTint());
    this.scene.cameras.main.shake(120, 0.008);

    // KuaiKuai oracle check
    if (
      this.oracleMods.kuaiKuaiStunChance > 0 &&
      Math.random() < this.oracleMods.kuaiKuaiStunChance
    ) {
      this.onKuaiKuaiTrigger?.(this.x, this.y);
    }

    return true;
  }

  public update(time: number, delta: number): void {
    if (this.isTransforming) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dtSec = delta / 1000;

    // Soul drain when in beast form
    if (this.formId !== 'human') {
      const drain = this.form.soulDrainPerSec * this.oracleMods.soulDrainMultiplier * dtSec;
      const blockedByCeiling =
        this.formId === 'dog' && this.hasCeilingAbove?.(this.x, body.bottom, FORMS.human.height);
      this.soul = Math.max(blockedByCeiling ? 1 : 0, this.soul - drain);
      if (this.soul <= 0 && !blockedByCeiling) {
        this.switchForm('human');
      }
    }

    // Form switching hotkeys
    if (Phaser.Input.Keyboard.JustDown(this.key1)) this.switchForm('human');
    else if (Phaser.Input.Keyboard.JustDown(this.key2)) this.switchForm('ox');
    else if (Phaser.Input.Keyboard.JustDown(this.key3)) this.switchForm('horse');
    else if (Phaser.Input.Keyboard.JustDown(this.key4)) this.switchForm('dog');
    else if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
      if (this.formId !== 'human') {
        this.switchForm('human');
      } else {
        const idx = (FORM_ORDER.indexOf(this.formId) + 1) % FORM_ORDER.length;
        this.switchForm(FORM_ORDER[idx]);
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.keyQ)) {
      if (this.formId !== 'human') {
        this.switchForm('human');
      } else {
        const idx = (FORM_ORDER.indexOf(this.formId) - 1 + FORM_ORDER.length) % FORM_ORDER.length;
        this.switchForm(FORM_ORDER[idx]);
      }
    }

    if (this.isTransforming) return;

    // Read directional & gamepad inputs
    const pad = this.scene.input.gamepad?.getPad(0);
    const left =
      this.cursors.left.isDown || this.keyA.isDown || (pad ? pad.left || pad.axes[0]?.getValue() < -0.35 : false);
    const right =
      this.cursors.right.isDown || this.keyD.isDown || (pad ? pad.right || pad.axes[0]?.getValue() > 0.35 : false);
    const down =
      this.cursors.down.isDown || this.keyS.isDown || (pad ? pad.down || pad.axes[1]?.getValue() > 0.5 : false);
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keyW) ||
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      Boolean(pad && pad.A);
    const attackPressed =
      Phaser.Input.Keyboard.JustDown(this.keyJ) ||
      Phaser.Input.Keyboard.JustDown(this.keyZ) ||
      Boolean(pad && pad.X);
    const dashPressed =
      Phaser.Input.Keyboard.JustDown(this.keyK) ||
      Phaser.Input.Keyboard.JustDown(this.keyX) ||
      Phaser.Input.Keyboard.JustDown(this.keyShift) ||
      Boolean(pad && pad.B);
    const specialPressed =
      Phaser.Input.Keyboard.JustDown(this.keyL) ||
      Phaser.Input.Keyboard.JustDown(this.keyC) ||
      Boolean(pad && pad.Y);

    // Invuln blink
    if (time < this.invulnUntil && time >= this.dashUntil) {
      this.setAlpha(Math.floor(time / 60) % 2 === 0 ? 0.5 : 1);
    } else {
      this.setAlpha(1);
    }

    // Dash trail
    if (time < this.dashUntil) {
      if (time - this.lastAfterimageAt > 35) {
        this.spawnAfterimage();
        this.lastAfterimageAt = time;
      }
      return;
    }

    if (time < this.hurtUntil) {
      if (this.formId === 'human') this.play('human_hurt', true);
      return;
    }

    // Crouch (Human form kneels & crawls at 48px height to pass under low ducts)
    const onGround = body.blocked.down || body.touching.down;
    if (this.formId === 'human' && down && onGround) {
      if (!this.isCrouching) {
        this.isCrouching = true;
        this.setScale(this.humanScale, this.humanScale * 0.5);
        const texW = 68 / this.humanScale;
        const texH = 48 / (this.humanScale * 0.5);
        body.setSize(texW, texH);
        body.setOffset((this.width - texW) / 2, this.height - texH - 12);
      }
    } else if (this.isCrouching) {
      const blockedByCeiling = this.hasCeilingAbove?.(this.x, body.bottom, FORMS.human.height);
      if (!blockedByCeiling) {
        this.isCrouching = false;
        this.applyFormBody(this.formId);
      }
    }

    // Movement
    let moveSpeed = this.form.speed;
    if (this.formId === 'human') {
      moveSpeed *= this.oracleMods.humanSpeedMultiplier;
    }
    if (this.isCrouching) moveSpeed *= 0.5;
    if (this.isSlowed && !this.form.immuneToSlow) moveSpeed *= 0.48;

    if (left && !right) {
      body.setVelocityX(-moveSpeed);
      this.facing = -1;
      this.setFlipX(true);
    } else if (right && !left) {
      body.setVelocityX(moveSpeed);
      this.facing = 1;
      this.setFlipX(false);
    } else {
      body.setVelocityX(0);
    }

    // Drop down through one-way platforms (S + Jump) or normal Jump
    if (jumpPressed && onGround) {
      if (down && body.bottom < 500) {
        this.dropThroughUntil = time + 240;
        this.y += 6;
      } else {
        body.setVelocityY(this.form.jumpVelocity);
        SoundSynth.jump();
      }
    }

    // Dash
    if (dashPressed && time >= this.dashCooldownUntil) {
      this.performDash(time);
    }

    // Attack
    if (attackPressed && time >= this.attackCooldownUntil) {
      this.performAttack(time);
    }

    // Special
    if (specialPressed && time >= this.specialCooldownUntil) {
      this.performSpecial(time);
    }

    this.updateAnimation(time, onGround, Math.abs(body.velocity.x) > 10);
    this.isSlowed = false;
  }

  private updateAnimation(time: number, onGround: boolean, isMoving: boolean): void {
    if (this.formId === 'human' && this.isCrouching) {
      if (isMoving) {
        this.play('human_run', true);
      } else {
        this.play('human_idle', true);
      }
      return;
    }

    if (this.formId === 'human' && time < this.specialAnimUntil) {
      this.play('human_ult', true);
      return;
    }

    if (time < this.attackAnimUntil) {
      this.play(`${this.formId}_attack`, true);
      return;
    }

    if (!onGround) {
      if (this.formId === 'human') {
        const body = this.body as Phaser.Physics.Arcade.Body;
        this.anims.stop();
        // Map vertical velocity to jump rise (14), apex (15), or fall (16)
        const vy = body.velocity.y;
        const frame = vy < -180 ? 14 : vy < 60 ? 15 : 16;
        this.setFrame(frame);
      } else {
        this.play(`${this.formId}_jump`, true);
      }
      return;
    }

    if (isMoving) {
      this.play(`${this.formId}_run`, true);
    } else {
      this.play(`${this.formId}_idle`, true);
    }
  }

  private performDash(time: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.dashUntil = time + this.form.dashDurationMs;
    this.invulnUntil = Math.max(this.invulnUntil, this.dashUntil + 40);
    this.dashCooldownUntil = time + 620 * this.oracleMods.dashCooldownMultiplier;
    body.setVelocityX(this.facing * this.form.dashSpeed);
    body.setVelocityY(0);
    SoundSynth.dash();

    // Horse dash deals contact damage
    if (this.formId === 'horse') {
      this.onAttack?.({
        x: this.x + this.facing * 24,
        y: this.y,
        width: 58,
        height: 44,
        damage: this.godMode ? 9999 : Math.round(24 * this.oracleMods.attackDamageMultiplier),
        armorPiercing: this.godMode,
        knockbackX: this.facing * 260,
        isDogBite: false,
      });
    }
  }

  private performAttack(time: number): void {
    if (time > this.comboResetAt) {
      this.comboStep = 0;
    }
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetAt = time + 550;
    this.attackCooldownUntil = time + this.form.attackCooldownMs;
    this.attackAnimUntil = time + 220;

    const comboMult = this.comboStep === 2 ? 1.35 : 1.0;
    const dmg = this.godMode
      ? 9999
      : Math.round(this.form.attackDamage * comboMult * this.oracleMods.attackDamageMultiplier);

    if (this.formId === 'ox') SoundSynth.heavyHit();
    else SoundSynth.punch();

    // Visual slash arc
    const slashX = this.x + this.facing * (this.form.attackRange * 0.65);
    const slash = this.scene.add.rectangle(
      slashX,
      this.y,
      this.form.attackRange,
      this.formId === 'ox' ? 42 : 26,
      this.form.accentColor,
      0.55
    );
    slash.setDepth(12);
    this.scene.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: 1.25,
      duration: 110,
      onComplete: () => slash.destroy(),
    });

    this.onAttack?.({
      x: slashX,
      y: this.y,
      width: this.form.attackRange + 12,
      height: this.formId === 'ox' ? 52 : 38,
      damage: dmg,
      armorPiercing: this.godMode || this.form.armorPiercing,
      knockbackX: this.facing * (this.formId === 'ox' ? 280 : 140),
      isDogBite: this.formId === 'dog',
    });
  }

  private performSpecial(time: number): void {
    this.specialCooldownUntil = time + this.form.specialCooldownMs;

    if (this.formId === 'human') {
      // 滑椅閃避: quick backward/forward chair slide + brief invuln
      this.specialAnimUntil = time + 320;
      this.performDash(time);
      this.showFloatingText('滑椅閃避!', '#93c5fd');
      return;
    }

    if (this.formId === 'ox') {
      // 無限加班震波: huge AoE armor-piercing shockwave + stun
      SoundSynth.heavyHit();
      this.scene.cameras.main.shake(180, 0.012);
      const ring = this.scene.add.circle(this.x, this.y, 18, 0xf59e0b, 0.45);
      ring.setDepth(11);
      this.scene.tweens.add({
        targets: ring,
        radius: 130,
        alpha: 0,
        duration: 280,
        onComplete: () => ring.destroy(),
      });
      this.showFloatingText('無限加班震波!', '#fbbf24');
      this.onAttack?.({
        x: this.x,
        y: this.y,
        width: 240,
        height: 140,
        damage: this.godMode ? 9999 : Math.round(52 * this.oracleMods.attackDamageMultiplier),
        armorPiercing: true,
        knockbackX: this.facing * 320,
        isDogBite: false,
        isSpecial: true,
        stunMs: 1200,
      });
      return;
    }

    if (this.formId === 'horse') {
      // 音速趕打卡: super dash
      SoundSynth.dash();
      const body = this.body as Phaser.Physics.Arcade.Body;
      this.dashUntil = time + 320;
      this.invulnUntil = Math.max(this.invulnUntil, time + 360);
      body.setVelocity(this.facing * 880, 0);
      this.showFloatingText('音速趕打卡!', '#f87171');
      this.onAttack?.({
        x: this.x + this.facing * 60,
        y: this.y,
        width: 170,
        height: 54,
        damage: this.godMode ? 9999 : Math.round(42 * this.oracleMods.attackDamageMultiplier),
        armorPiercing: this.godMode,
        knockbackX: this.facing * 300,
        isDogBite: false,
        isSpecial: true,
      });
      return;
    }

    if (this.formId === 'dog') {
      // 搖尾乞憐狂咬: AoE charm stun + lifesteal bite
      SoundSynth.pickup();
      this.showFloatingText('搖尾乞憐!', '#4ade80');
      this.onAttack?.({
        x: this.x,
        y: this.y,
        width: 190,
        height: 90,
        damage: this.godMode ? 9999 : Math.round(30 * this.oracleMods.attackDamageMultiplier),
        armorPiercing: this.godMode,
        knockbackX: 0,
        isDogBite: true,
        isSpecial: true,
        stunMs: 1600,
      });
    }
  }

  private spawnAfterimage(): void {
    const frameName = this.anims.currentFrame?.textureFrame ?? 0;
    const ghost = this.scene.add.image(this.x, this.y, this.texture.key, frameName);
    ghost.setScale(this.scaleX, this.scaleY);
    ghost.setFlipX(this.flipX);
    ghost.setAlpha(0.45);
    ghost.setTint(this.form.accentColor);
    ghost.setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 160,
      onComplete: () => ghost.destroy(),
    });
  }

  public showFloatingText(msg: string, color = '#ffffff'): void {
    const txt = this.scene.add
      .text(this.x, this.y - 36, msg, {
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.scene.tweens.add({
      targets: txt,
      y: txt.y - 26,
      alpha: 0,
      duration: 750,
      onComplete: () => txt.destroy(),
    });
  }
}
