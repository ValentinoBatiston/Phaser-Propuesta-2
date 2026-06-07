// URL to explain PHASER scene: https://rexrainbow.github.io/phaser3-rex-notes/docs/site/scene/

export default class Game extends Phaser.Scene {
  constructor() {
    super("game");
  }

  init(data) {
    this.score = data.score || 0;
    this.currentMap = data.map || "map";
    this.levelStars = 0;
  }

  preload() {
    this.load.tilemapTiledJSON("map", "public/assets/tilemap/map.json");
    this.load.tilemapTiledJSON("map2","public/assets/tilemap/map2.json");
    this.load.tilemapTiledJSON("map3","public/assets/tilemap/map3.json");
    this.load.image("tileset", "public/assets/texture.png");
    this.load.image("star", "public/assets/star.png");
    this.load.image("enemy", "public/assets/bomb.png");
    this.load.image("door", "public/assets/door.png");

    this.load.spritesheet("dude", "./public/assets/dude.png", {
      frameWidth: 17,
      frameHeight: 23,
    });
  }

  create() {
    const map = this.make.tilemap({
      key: this.currentMap
    });
    this.cameras.main.setBounds(0,0,map.widthInPixels,map.heightInPixels);
    this.physics.world.setBounds(0,0,map.widthInPixels,map.heightInPixels);

    // Parameters are the name you gave the tileset in Tiled and then the key of the tileset image in
    // Phaser's cache (i.e. the name you used in preload)
    const tileset = map.addTilesetImage("tileset", "tileset");

    // Parameters: layer name (or index) from Tiled, tileset, x, y
    const belowLayer = map.createLayer("Fondo", tileset, 0, 0);
    const platformLayer = map.createLayer("Plataformas", tileset, 0, 0);
    const objectsLayer = map.getObjectLayer("Objetos");

    // Find in the Object Layer, the name "dude" and get position
    const spawnPoint = map.findObject(
      "Objetos",
      (obj) => obj.name === "player"
    );
    console.log("spawnPoint", spawnPoint);

    this.player = this.physics.add.sprite(spawnPoint.x, spawnPoint.y, "dude");
    this.cameras.main.startFollow(this.player);

    this.player.setBounce(0.2);
    this.player.setCollideWorldBounds(true);

    this.enemies = this.physics.add.group();
    this.physics.add.collider(this.enemies,platformLayer);

    this.canShowDoorMessage = true;

    this.anims.create({
      key: "left",
      frames: this.anims.generateFrameNumbers("dude", { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1,
    });

    this.anims.create({
      key: "turn",
      frames: [{ key: "dude", frame: 4 }],
      frameRate: 20,
    });

    this.anims.create({
      key: "right",
      frames: this.anims.generateFrameNumbers("dude", { start: 5, end: 8 }),
      frameRate: 10,
      repeat: -1,
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    platformLayer.setCollisionByProperty({ esColisionable: true });
    this.physics.add.collider(this.player, platformLayer);

    // tiles marked as colliding
    /*
    const debugGraphics = this.add.graphics().setAlpha(0.75);
    platformLayer.renderDebug(debugGraphics, {
      tileColor: null, // Color of non-colliding tiles
      collidingTileColor: new Phaser.Display.Color(243, 134, 48, 255), // Color of colliding tiles
      faceColor: new Phaser.Display.Color(40, 39, 37, 255), // Color of colliding face edges
    });
    */

    // Create empty group of starts
    this.stars = this.physics.add.group();

    // find object layer
    // if type is "stars", add to stars group
    objectsLayer.objects.forEach((objData) => {
      console.log(objData);
      const { x = 0, y = 0, name, type } = objData;
      switch (type) {
        case "star": {
          // add star to scene
          // console.log("estrella agregada: ", x, y);
          const star = this.stars.create(x, y, "star");
          star.setBounceY(Phaser.Math.FloatBetween(0.4, 0.8));
          break;
        }
        case "door": {

          this.door = this.physics.add.staticSprite(x,y,"door");

          break;
        }

        case "enemy": {

          const enemy = this.enemies.create(x, y, "enemy");

          enemy.setVelocityX(100);

          enemy.setBounce(1);

          enemy.setCollideWorldBounds(true);

          enemy.direction = 1;

          break;
        }
      }
    });

    // add collision between player and stars
    this.physics.add.collider(
      this.player,
      this.stars,
      this.collectStar,
      null,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.hitEnemy,
      null,
      this
    );
    // add overlap between stars and platform layer
    this.physics.add.collider(this.stars, platformLayer);

    this.scoreText = this.add.text(16, 16, `Score: ${this.score}`, {
      fontSize: "32px",
      fill: "#000",
    });

    this.messageText = this.add.text(
      240,
      20,
      "",
      {
      fontSize: "24px",
      fill: "#000000",
      }
    );

// Para que siga visible aunque la cámara se mueva
this.messageText.setScrollFactor(0);

    this.physics.add.overlap(
      this.player,
      this.door,
      this.reachDoor,
      null,
      this
    );
  }

  update() {
    // update game objects
    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-160);

      this.player.anims.play("left", true);
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(160);

      this.player.anims.play("right", true);
    } else {
      this.player.setVelocityX(0);

      this.player.anims.play("turn");
    }

    if (this.cursors.up.isDown) {
      this.player.setVelocityY(-330);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
      console.log("Phaser.Input.Keyboard.JustDown(this.keyR)");
      this.scene.restart();
    }

    this.enemies.children.iterate((enemy) => {

      if (!enemy) return;

      if (enemy.body.blocked.left) {

        enemy.setVelocityX(100);

      }

      if (enemy.body.blocked.right) {

        enemy.setVelocityX(-100);

      }

    });
  }

  collectStar(player, star) {

    star.disableBody(true, true);

    this.score += 10;

    this.levelStars++;

    this.scoreText.setText(`Score: ${this.score}`);
  }

  reachDoor() {

    if (this.levelStars < 5) {

      if (!this.canShowDoorMessage) {
        return;
      }

      this.canShowDoorMessage = false;

      this.messageText.setText(
        "Necesitas juntar las 5 estrellas"
      );

      this.time.delayedCall(2000, () => {

        this.messageText.setText("");
        this.canShowDoorMessage = true;

      });

      return;
    }

    if (this.currentMap === "map") {

      this.scene.restart({
        map: "map2",
        score: this.score
      });

    } else if (this.currentMap === "map2") {

      this.scene.restart({
        map: "map3",
        score: this.score
      });

    } else {

      this.messageText.setText(
        "¡Ganaste el juego!"
      );

      this.physics.pause();
    }
  }

  hitEnemy(player, enemy) {

    alert("Perdiste");

    this.scene.restart({
      map: this.currentMap,
      score: 0
    });
  }
}
