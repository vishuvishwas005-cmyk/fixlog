import { SEVERITIES } from '../utils/bugRules.js';
import { createBeetle, createJar } from './beetle.js';
import { clamp, ease, mix, turn } from './math.js';

const SIZE = { Low: 0.46, Medium: 0.54, High: 0.66, Critical: 0.86 };
const SPEED = { Low: 1.5, Medium: 1.2, High: 1, Critical: 0.8 };
const FLOOR_Z = 0.55; // middle of the floor
const LEADER_ANGLE = -0.62; // the way the big first beetle faces
const FLY_SECONDS = 1.9;

// Keeps one insect on the floor for every bug that is not resolved.
export function createInsects(scene, calm) {
  let insects = [];
  let leader = null; // the big beetle at the top of the page
  let demo = null; // used as leader when there is no open bug
  let room = { x: 7, z: 3.6 };
  let firstTime = true;

  function addInsect(bug, index) {
    const beetle = createBeetle(bug.severity);
    scene.add(beetle.group);
    return {
      bug,
      beetle,
      severity: bug.severity,
      size: SIZE[bug.severity],
      radius: 1.75 * SIZE[bug.severity],
      x: Math.sin(index * 2.4) * room.x * 0.7,
      z: FLOOR_Z + Math.cos(index * 1.7) * room.z * 0.7,
      angle: index * 1.9,
      step: index,
      seed: index * 2,
      jar: null,
      jarDrop: 1, // 0 is high in the air and 1 is on the floor
      flying: null, // seconds since take-off
    };
  }

  function removeJar(insect) {
    if (insect.jar) scene.remove(insect.jar);
    insect.jar = null;
  }

  function removeInsect(insect) {
    scene.remove(insect.beetle.group);
    removeJar(insect);
  }

  function setBugs(bugs, flyingId) {
    const openBugs = bugs.filter((bug) => bug.status !== 'Resolved');

    insects = insects.filter((insect) => {
      if (insect.flying !== null) return true;
      const bug = openBugs.find((item) => item._id === insect.bug._id);
      if (bug && bug.severity === insect.severity) {
        insect.bug = bug;
        return true;
      }
      if (insect.bug._id === flyingId && !calm) {
        insect.flying = 0;
        return true;
      }
      removeInsect(insect);
      return false;
    });

    for (const bug of openBugs) {
      const exists = insects.some((i) => i.flying === null && i.bug._id === bug._id);
      if (!exists) insects.push(addInsect(bug, insects.length));
    }

    let jarCount = 0;
    for (const insect of insects) {
      if (insect.flying !== null) continue;
      const caught = insect.bug.status === 'In Progress';
      if (caught && !insect.jar) {
        insect.jar = createJar();
        scene.add(insect.jar);
        insect.jarDrop = firstTime || calm ? 1 : 0;
        if (firstTime) {
          insect.x = clamp(room.x * (0.8 - jarCount * 0.44), -room.x, room.x);
          insect.z = FLOOR_Z + room.z * (jarCount % 2 ? 0.45 : -0.1);
        }
      }
      if (!caught) removeJar(insect);
      if (caught) jarCount++;
    }
    firstTime = false;
    chooseLeader();
  }

  function chooseLeader() {
    const walking = insects
      .filter((insect) => insect.flying === null && !insect.jar)
      .sort((a, b) => SEVERITIES.indexOf(b.severity) - SEVERITIES.indexOf(a.severity));

    if (walking.length === 0 && !demo) {
      demo = addInsect({ _id: 'demo', severity: 'Critical' }, 0);
      demo.isDemo = true;
    }
    if (demo) demo.beetle.group.visible = walking.length === 0;

    const next = walking[0] ?? demo;
    if (next !== leader && leader === null) {
      Object.assign(next, { x: 0, z: 0, angle: LEADER_ANGLE });
    }
    leader = next;
  }

  // The insect opens its wings and leaves for the collection.
  function flyAway(insect, seconds) {
    insect.flying += seconds;
    insect.step += seconds * 14;
    const { group, setPose } = insect.beetle;
    group.position.y = Math.max(0, insect.flying - 0.35) ** 2 * 6;
    group.position.z -= seconds * insect.flying * 3;
    group.rotation.x = -0.35 * clamp(insect.flying * 2);
    setPose({ step: insect.step, stride: 0.4, flying: ease(insect.flying / 0.4) });
    if (insect.jar) insect.jar.position.y += seconds * 16;
  }

  function walk(insect, seconds, time) {
    const speed = SPEED[insect.severity];
    insect.angle += Math.sin(time * 0.9 + insect.seed) * 0.016;

    // Turn back near the edge of the floor.
    const nearEdge =
      Math.abs(insect.x) > room.x - insect.radius * 0.5 ||
      Math.abs(insect.z - FLOOR_Z) > room.z - insect.radius * 0.3;
    if (nearEdge) {
      insect.angle += turn(insect.angle, Math.atan2(-insect.x, FLOOR_Z - insect.z)) * 0.045;
    }

    // Turn away from the others.
    for (const other of insects) {
      if (other === insect || other.flying !== null) continue;
      const dx = insect.x - other.x;
      const dz = insect.z - other.z;
      const distance = Math.hypot(dx, dz) || 1;
      const space = (insect.radius + other.radius) * (other.jar ? 1 : 0.8);
      if (distance < space) {
        insect.angle += turn(insect.angle, Math.atan2(dx, dz)) * 0.07;
        const push = Math.min(0.05, space - distance);
        insect.x += (dx / distance) * push;
        insect.z += (dz / distance) * push;
      }
    }

    insect.x = clamp(insect.x + Math.sin(insect.angle) * speed * seconds, -room.x, room.x);
    insect.z = clamp(
      insect.z + Math.cos(insect.angle) * speed * seconds,
      FLOOR_Z - room.z,
      FLOOR_Z + room.z
    );
    insect.step += (speed * seconds * 6.5) / insect.size;
  }

  function moveInJar(insect, seconds, time) {
    insect.jarDrop = Math.min(1, insect.jarDrop + seconds / 0.75);
    insect.angle += Math.sin(time * 2 + insect.seed) * 0.008;
    insect.step += seconds * 3;

    // Fall first, then one small bounce.
    const drop = insect.jarDrop;
    const height =
      drop < 0.6 ? 1 - (drop / 0.6) ** 2 : Math.sin(((drop - 0.6) / 0.4) * Math.PI) * 0.07;
    insect.jar.position.set(insect.x, height * 9, insect.z);
  }

  // toFloor: 0 at the top of the page, 1 when the floor is on screen.
  // apart: 1 when the big beetle is in pieces.
  function update({ seconds, time, toFloor, apart, highlightedId }) {
    const everyone = leader === demo ? [demo, ...insects] : insects;

    for (const insect of everyone) {
      if (insect.flying !== null) {
        flyAway(insect, seconds);
        continue;
      }
      const isLeader = insect === leader;
      const { group, setPose } = insect.beetle;

      if (isLeader && toFloor < 0.6) {
        // Walk back to the centre and stand there.
        insect.x = mix(insect.x, 0, 0.07);
        insect.z = mix(insect.z, 0, 0.07);
        insect.angle += turn(insect.angle, LEADER_ANGLE) * 0.07;
        if (!calm) insect.step += seconds * 1.6;
        setPose({ step: insect.step, stride: 0.16 * (1 - apart), apart });
      } else if (insect.jar) {
        moveInJar(insect, calm ? 0 : seconds, time);
        setPose({ step: insect.step, stride: 0.35 });
      } else {
        const stopped = calm || insect.isDemo || insect.bug._id === highlightedId;
        if (!stopped) walk(insect, seconds, time);
        setPose({ step: insect.step, stride: stopped ? 0 : 1 });
      }

      // Only the leader is visible before the floor is reached.
      const scale = isLeader
        ? mix(1.12, insect.size, toFloor)
        : insect.size * ease((toFloor - 0.25) / 0.5);
      group.visible = scale > 0.01 && !(insect.isDemo && toFloor > 0.9);
      group.scale.setScalar(Math.max(scale, 0.001));
      group.position.set(insect.x, isLeader ? 0.35 * apart : 0, insect.z);
      group.rotation.set(0, insect.angle, 0);

      if (insect.jar) {
        insect.jar.visible = toFloor > 0.3;
        insect.jar.scale.setScalar(insect.radius * 1.12 * ease((toFloor - 0.3) / 0.4) + 0.001);
      }
    }

    insects = insects.filter((insect) => {
      const gone = insect.flying > FLY_SECONDS;
      if (gone) removeInsect(insect);
      return !gone;
    });
  }

  return {
    setBugs,
    update,
    setRoom: (size) => {
      room = size;
    },
    getAll: () => insects.filter((insect) => insect.flying === null),
    getLeaderParts: () => leader.beetle.parts,
  };
}
