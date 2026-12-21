import { ErrorCode } from "../constants/errors";
import { requireString } from "../utils/requireString";

export class State {
  name: string;

  constructor(name: string) {
    this.name = requireString(name);
    if (!this.name) throw new Error(ErrorCode.INVALID_STATE_NAME);
  }
}