import { Component } from "@core/Component";

export class OwnedByPlugin extends Component {
  constructor(public readonly ownerId: string) {
    super();
  }
}
